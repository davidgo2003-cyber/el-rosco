// @ts-expect-error: los tests corren en Node, pero el proyecto no incluye sus tipos
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
// @ts-expect-error
import { tmpdir } from "node:os";
// @ts-expect-error
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buscarDirecciones, crearMoviles, type Moviles } from "../../electron/moviles";
import { MAX_JUGADORES } from "../motor/mecha";
import type { EnvioMecha, RespuestaMovil } from "./mecha";
import type { SalaMoviles } from "./moviles";
import type { EnvioPulsadores, PulsacionMovil } from "./pulsadores";

let carpeta: string;
let moviles: Moviles;
let sala: SalaMoviles;
let respuestas: RespuestaMovil[] = [];
let pulsaciones: PulsacionMovil[] = [];
let hora = 0;
let base = "";

beforeEach(async () => {
  carpeta = await mkdtemp(join(tmpdir(), "rosco-"));
  await mkdir(join(carpeta, "assets"));
  const archivos = {
    "movil.html": "pagina",
    "index.html": "presentador",
    "assets/movil.js": "movil",
    "assets/comun.js": "comun",
    "assets/index.js": "RESPUESTAS",
    "manifest.json": JSON.stringify({
      "movil.html": { file: "assets/movil.js", imports: ["_comun.js"] },
      "_comun.js": { file: "assets/comun.js" },
      "index.html": { file: "assets/index.js", imports: ["_comun.js"] }
    })
  };
  for (const [nombre, texto] of Object.entries(archivos)) await writeFile(join(carpeta, nombre), texto);

  hora = 1_000_000;
  respuestas = [];
  pulsaciones = [];
  moviles = crearMoviles({
    raiz: carpeta,
    avisar: (nueva) => (sala = nueva),
    alResponder: (respuesta) => respuestas.push(respuesta),
    alPulsar: (pulsacion) => pulsaciones.push(pulsacion),
    anfitrion: "127.0.0.1",
    direcciones: () => ["127.0.0.1"],
    ahora: () => hora
  });
  await moviles.abrir([0]);
  base = sala.direcciones[0]!;
});
afterEach(async () => {
  moviles.cerrar();
  await rm(carpeta, { recursive: true });
});

const mandar = (ruta: string, dato: object, cabeceras: Record<string, string> = {}) =>
  fetch(base + ruta, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: base, ...cabeceras },
    body: JSON.stringify(dato)
  });

async function entrar(nombre: string, codigo = sala.codigo) {
  const respuesta = await mandar("/entrar", { codigo, nombre });
  const galleta = respuesta.headers.get("set-cookie")?.split(";")[0] ?? "";
  return { estado: respuesta.status, dato: (await respuesta.json()) as { error?: string }, Cookie: galleta };
}

/** Abre la conexión por la que el móvil recibe los avisos. */
async function escuchar(Cookie: string) {
  const corte = new AbortController();
  const respuesta = await fetch(`${base}/eventos`, { headers: { Cookie }, signal: corte.signal });
  const lector = respuesta.body!.pipeThrough(new TextDecoderStream()).getReader();
  let texto = "";
  return {
    estado: respuesta.status,
    cerrar: () => corte.abort(),
    async hasta(buscado: string) {
      while (!texto.includes(buscado)) {
        const { done, value } = await lector.read();
        if (done) throw new Error(`Se ha cerrado sin decir ${buscado}`);
        texto += value;
      }
      return texto;
    }
  };
}

describe("servidor de los móviles", () => {
  it("solo sirve los archivos de la página del móvil", async () => {
    for (const ruta of ["/", "/movil.html", "/assets/movil.js", "/assets/comun.js"]) {
      expect((await fetch(base + ruta)).status, ruta).toBe(200);
    }
    for (const ruta of ["/index.html", "/assets/index.js", "/manifest.json", "/..%2fpackage.json", "/assets/../index.html"]) {
      expect((await fetch(base + ruta)).status, ruta).toBe(404);
    }
  });

  it("se entra con el código y un nombre, y el presentador lo ve", async () => {
    expect((await entrar("Ana", "0000")).dato.error).toBe("codigo");
    expect((await entrar("  <> ")).dato.error).toBe("nombre");
    const { Cookie, estado } = await entrar("  Ana   <b>María ");
    expect(estado).toBe(200);
    const flujo = await escuchar(Cookie);
    await flujo.hasta('"tipo":"sala"');
    expect(sala.jugadores).toMatchObject([{ nombre: "Ana bMaría", conectado: true, saludos: 0 }]);
    await mandar("/saludar", {}, { Cookie });
    expect(sala.jugadores[0]!.saludos).toBe(1);
    flujo.cerrar();
  });

  it("en la Noche de concurso, cada móvil elige uno de los equipos que quedan", async () => {
    moviles.fijarEquipos(["Los Búhos", "Zorros"]);
    expect(sala).toMatchObject({ equipos: ["Los Búhos", "Zorros"], plazas: 2 });
    expect((await mandar("/puerta", { codigo: "0000" })).status).toBe(403);
    expect(await (await mandar("/puerta", { codigo: sala.codigo })).json()).toEqual({ equipos: ["Los Búhos", "Zorros"] });
    expect((await entrar("Ana")).dato.error).toBe("equipo");
    // Vale sin tildes ni mayúsculas, y se guarda como el equipo
    const { Cookie } = await entrar("los buhos");
    const flujo = await escuchar(Cookie);
    await flujo.hasta('"tipo":"sala"');
    expect(sala.jugadores.map((j) => j.nombre)).toEqual(["Los Búhos"]);
    expect(await (await mandar("/puerta", { codigo: sala.codigo })).json()).toEqual({ equipos: ["Zorros"] });
    expect((await entrar("Los Búhos")).dato.error).toBe("repetido");
    flujo.cerrar();
    // Al quitarlos, se vuelve a escribir el nombre
    moviles.fijarEquipos(null);
    expect(await (await mandar("/puerta", { codigo: sala.codigo })).json()).toEqual({ equipos: null });
  });

  it("la llave de un jugador no llega a los demás ni al presentador", async () => {
    const { Cookie } = await entrar("Ana");
    const flujo = await escuchar(Cookie);
    const texto = await flujo.hasta('"tipo":"sala"');
    const llave = Cookie.split("=")[1]!;
    expect(llave).toHaveLength(48);
    expect(texto + JSON.stringify(sala)).not.toContain(llave);
    flujo.cerrar();
  });

  it("no admite nombres repetidos, pero sí recuperar el sitio tras un corte", async () => {
    const { Cookie } = await entrar("Ana");
    const flujo = await escuchar(Cookie);
    await flujo.hasta("sala");
    expect((await entrar("ANÁ")).dato.error).toBe("repetido");
    const { id } = sala.jugadores[0]!;
    // Sin señales, se le da por desconectado
    hora += 12_000;
    moviles.revisar();
    expect(sala.jugadores[0]!.conectado).toBe(false);
    expect((await entrar("Ana")).estado).toBe(200);
    expect(sala.jugadores.map((j) => j.id)).toEqual([id]);
    // La llave antigua ya no vale
    expect((await mandar("/saludar", {}, { Cookie })).status).toBe(401);
    flujo.cerrar();
  });

  it("caben ocho", async () => {
    for (let i = 0; i < 8; i++) expect((await entrar(`Jugador ${i}`)).estado).toBe(200);
    expect((await entrar("Otro")).dato.error).toBe("llena");

    // Se puede ampliar, y reducir sin echar a nadie
    moviles.cambiarPlazas(9);
    expect((await entrar("Otro")).estado).toBe(200);
    expect((await entrar("Uno más")).dato.error).toBe("llena");
    for (const mala of [8, 1, MAX_JUGADORES + 1, 10.5, "10", null]) moviles.cambiarPlazas(mala);
    expect(sala.plazas).toBe(9);
    moviles.cambiarPlazas(MAX_JUGADORES);
    expect(sala.plazas).toBe(MAX_JUGADORES);
  });

  it("frena a quien prueba códigos", async () => {
    for (let i = 0; i < 8; i++) await entrar("Ana", "0000");
    expect((await entrar("Ana")).estado).toBe(429);
    hora += 61_000;
    expect((await entrar("Ana")).estado).toBe(200);
  });

  it("rechaza lo que viene de otra web, lo enorme y a los desconocidos", async () => {
    const dato = { codigo: sala.codigo, nombre: "Ana" };
    expect((await mandar("/entrar", dato, { Origin: "http://otra.example" })).status).toBe(403);
    expect((await mandar("/entrar", dato, { "Content-Type": "text/plain" })).status).toBe(403);
    expect((await mandar("/entrar", { ...dato, nombre: "a".repeat(5000) })).status).toBe(400);
    expect((await mandar("/saludar", {})).status).toBe(401);
    expect((await fetch(`${base}/eventos`)).status).toBe(401);
    expect(sala.jugadores).toEqual([]);
  });

  it("avisa a quien se quita y a todos al cerrar", async () => {
    const ana = await escuchar((await entrar("Ana")).Cookie);
    const luis = await escuchar((await entrar("Luis")).Cookie);
    moviles.quitar(sala.jugadores[0]!.id);
    await ana.hasta('"tipo":"fuera"');
    expect(sala.jugadores.map((j) => j.nombre)).toEqual(["Luis"]);
    moviles.cerrar();
    await luis.hasta('"tipo":"cerrada"');
    expect(sala).toMatchObject({ abierta: false, jugadores: [] });
  });

  it("durante la partida, la pregunta solo llega a quien tiene la bomba y solo se le escucha a él", async () => {
    const galletas = [(await entrar("Ana")).Cookie, (await entrar("Luis")).Cookie] as const;
    const [ana, luis] = [await escuchar(galletas[0]), await escuchar(galletas[1])];
    const envio: EnvioMecha = {
      decorado: "plato",
      fase: "jugando",
      ids: sala.jugadores.map((j) => j.id),
      definicion: "PREGUNTA",
      partida: {
        jugadores: sala.jugadores.map(({ nombre, conectado }) => ({ nombre, cara: null, conectado, vidas: 3 })),
        vidas: 3,
        turno: 0,
        numero: 4,
        espera: 0,
        segundos: 9,
        duracion: 10,
        pista: { letra: "A", tipo: "empieza" },
        ultima: null,
        intento: { numero: 1, texto: "INTENTO" },
        ganador: null
      }
    };
    moviles.publicar(envio);
    expect(await ana.hasta('"tipo":"partida"')).toContain("PREGUNTA");
    const visto = await luis.hasta('"tipo":"partida"');
    expect(visto).not.toContain("PREGUNTA");
    expect(visto).not.toContain("INTENTO");

    const responder = (Cookie: string, numero: number, texto: string) =>
      mandar("/responder", { numero, texto }, { Cookie }).then((r) => r.status);
    expect(await responder(galletas[1], 4, "copio")).toBe(409);
    expect(await responder(galletas[0], 3, "tarde")).toBe(409);
    expect(await responder(galletas[0], 4, "  Árbol ")).toBe(200);
    expect(await responder(galletas[0], 4, "seguidas")).toBe(429);
    expect(respuestas).toEqual([{ id: sala.jugadores[0]!.id, numero: 4, texto: "Árbol" }]);
    expect((await entrar("Eva")).dato.error).toBe("empezada");

    moviles.publicar(null);
    expect((await entrar("Eva")).estado).toBe(200);
    ana.cerrar();
    luis.cerrar();
  });

  it("en Pulsadores avisa de quién pulsa, en orden, y la respuesta no sale hasta que se resuelve", async () => {
    const galletas = [(await entrar("Ana")).Cookie, (await entrar("Luis")).Cookie] as const;
    const luis = await escuchar(galletas[1]);
    const ids = sala.jugadores.map((j) => j.id);
    const cara = { color: "azul", avatar: "zorro" } as const;
    const envio: EnvioPulsadores = {
      juego: "pulsadores",
      decorado: "plato",
      fase: "jugando",
      ids,
      partida: {
        jugadores: sala.jugadores.map(({ nombre }) => ({ nombre, cara, conectado: true, puntos: -1, estado: "libre" })),
        total: 10,
        numero: 3,
        valor: 2,
        desempate: false,
        paso: "abierto",
        quien: null,
        rebote: false,
        segundos: 9,
        duracion: 15,
        ultima: { jugador: 0, puntos: 2, respuesta: "SECRETO", definicion: "PREGUNTA" },
        ganadores: null
      }
    };
    moviles.publicar(envio);
    expect(await luis.hasta('"tipo":"pulsadores"')).not.toMatch(/SECRETO|PREGUNTA/);

    const pulsar = (Cookie: string, numero: unknown) => mandar("/pulsar", { numero }, { Cookie }).then((r) => r.status);
    expect(await pulsar(galletas[1], 3)).toBe(200);
    expect(await pulsar(galletas[1], 3)).toBe(429);
    expect(await pulsar(galletas[0], 3)).toBe(200);
    expect(await pulsar(galletas[0], 2)).toBe(409);
    expect(pulsaciones).toEqual([
      { id: ids[1], numero: 3 },
      { id: ids[0], numero: 3 }
    ]);
    // Cada juego atiende solo lo suyo
    expect((await mandar("/responder", { numero: 3, texto: "hola" }, { Cookie: galletas[0] })).status).toBe(409);

    moviles.publicar({ ...envio, partida: { ...envio.partida, paso: "resultado" } });
    await luis.hasta("SECRETO");
    moviles.publicar({ ...envio, fase: "pausa" });
    hora += 1000;
    expect(await pulsar(galletas[0], 3)).toBe(409);
    luis.cerrar();
  });

  it("si se cierra mientras se abre, no queda abierta", async () => {
    const abriendo = moviles.abrir([0]);
    moviles.cerrar();
    await abriendo;
    expect(moviles.estado().abierta).toBe(false);
  });
});

it("propone primero la red de casa, y al final las virtuales", () => {
  const red = (address: string, internal = false) => [{ family: "IPv4", internal, address }];
  const direcciones = buscarDirecciones({
    "vEthernet (WSL)": red("172.20.0.1"),
    "Loopback Pseudo-Interface 1": red("127.0.0.1", true),
    Ethernet: red("169.254.3.4"),
    "Wi-Fi": red("192.168.1.20")
  });
  expect(direcciones).toEqual(["192.168.1.20", "172.20.0.1"]);
});
