<script lang="ts">
  import { untrack } from "svelte";
  import { CATEGORIAS_ALTURAS, NOMBRES_ALTURA } from "../datos/alturas";
  import { PALABRAS_MIMICA } from "../datos/mimica";
  import { OBJETOS_PRECIO } from "../datos/precios";
  import { TARJETAS_VETADAS } from "../datos/vetadas";
  import {
    anadirPropios,
    cartasATexto,
    objetosATexto,
    tarjetasATexto,
    textoAObjetos,
    textoATarjetas,
    type Guardado,
    type VetadasGuardadas,
    claveDe,
    copiarDelJuego,
    corrigeAlJuego,
    palabrasATexto,
    problemaDe,
    respuestasATexto,
    revisarPropios,
    textoACartas,
    textoAPalabras,
    textoARespuestas,
    type CategoriaGuardada,
    type GrupoGuardado,
    type JuegoPropio,
    type JuegosPropios
  } from "../datos/propios";
  import { TEMAS_SUBASTA } from "../datos/subasta";
  import { costeDe, type Edad } from "../datos/generacion";
  import { convertirRespuestaIA } from "../datos/generacionJuegos";
  import { normalizar } from "../datos/validacion";
  import { ERRORES } from "./erroresIA";
  import { TEMATICA_GENERAL } from "../datos/tematica";
  import type { PuentePresentador } from "../compartido/puente";
  import type { Taller } from "./juegosPropios";
  import { conMayuscula, contar } from "./texto";

  /** Contenidos de La Subasta, Mímica, Cinco alturas, Palabras vetadas y Sin pasarse: crear, corregir, importar y exportar. */
  interface Props {
    taller: Taller;
    puente:
      | Pick<PuentePresentador, "importarContenido" | "exportarContenido" | "estadoIA" | "pedirJuegoIA" | "alAvanzarIA" | "cancelarIA">
      | undefined;
    /** El juego con el que se abre. */
    inicial?: JuegoPropio;
    /** Abrir directamente el encargo a la IA. */
    conIA?: boolean;
    volver: () => void;
  }
  const { taller, puente, inicial = "subasta", conIA = false, volver }: Props = $props();
  $effect(() => {
    if (untrack(() => conIA)) void abrirIA();
  });
  const { propios, aviso } = $derived(taller);

  const NOMBRES: Record<JuegoPropio, string> = {
    subasta: "La Subasta",
    mimica: "Mímica",
    alturas: "Cinco alturas",
    vetadas: "Palabras vetadas",
    precios: "Sin pasarse"
  };
  const QUE: Record<JuegoPropio, [string, string]> = {
    subasta: ["tema", "temas"],
    mimica: ["categoría", "categorías"],
    alturas: ["categoría", "categorías"],
    vetadas: ["categoría", "categorías"],
    precios: ["categoría", "categorías"]
  };

  // svelte-ignore state_referenced_locally
  let juego = $state<JuegoPropio>(inicial);
  let mensaje = $state("");

  type Dato = Guardado;
  interface Fila {
    clave: string;
    nombre: string;
    tematica: string;
    detalle: string;
    origen: "juego" | "tuyo" | "corregido";
  }

  const nombreDe = (d: Dato) => ("tema" in d ? d.tema : d.categoria);
  const detalleDe = (d: Dato) =>
    "respuestas" in d
      ? contar(d.respuestas.length, "respuesta")
      : "palabras" in d
        ? contar(Object.values(d.palabras).flat().length, "palabra")
        : "tarjetas" in d
          ? contar(d.tarjetas.length, "tarjeta")
          : "objetos" in d
            ? contar(d.objetos.length, "carta")
            : contar(Object.values(d.alturas).flat().length, "carta");

  /** Lo del juego que todavía no se ha corregido, para enseñarlo debajo de lo tuyo. */
  function delJuego(j: JuegoPropio): Dato[] {
    if (j === "subasta") return TEMAS_SUBASTA.map((t) => copiarDelJuego("subasta", t.id)!);
    if (j === "mimica") return [...new Set(PALABRAS_MIMICA.map((p) => p.categoria))].map((c) => copiarDelJuego("mimica", c)!);
    if (j === "vetadas") return [...new Set(TARJETAS_VETADAS.map((t) => t.categoria))].map((c) => copiarDelJuego("vetadas", c)!);
    if (j === "precios") return [...new Set(OBJETOS_PRECIO.map((o) => o.categoria))].map((c) => copiarDelJuego("precios", c)!);
    return CATEGORIAS_ALTURAS.map((c) => copiarDelJuego("alturas", c.categoria)!);
  }

  const filas = $derived.by((): Fila[] => {
    const suyos = $propios[juego] as Dato[];
    const claves = new Set(suyos.map((d) => claveDe(juego, d)));
    const fila = (d: Dato, origen: Fila["origen"]): Fila => ({
      clave: claveDe(juego, d),
      nombre: nombreDe(d),
      tematica: d.tematica,
      detalle: detalleDe(d),
      origen
    });
    return [
      ...suyos.map((d) => fila(d, corrigeAlJuego(juego, d) ? "corregido" : "tuyo")),
      ...delJuego(juego).filter((d) => !claves.has(claveDe(juego, d))).map((d) => fila(d, "juego"))
    ];
  });

  // ---- Formulario: todo como texto, una línea por respuesta, palabra o carta ----
  interface Borrador {
    clave: string | null;
    id: string;
    nombre: string;
    tematica: string;
    /** Subasta: respuestas. Mímica: 3 niveles. Alturas: 5 alturas. */
    textos: string[];
  }
  let borrador = $state<Borrador | null>(null);
  let problema = $state("");

  function abrir(clave: string | null) {
    problema = "";
    mensaje = "";
    const suyo = ($propios[juego] as Dato[]).find((d) => claveDe(juego, d) === clave);
    const dato = suyo ?? delJuego(juego).find((d) => claveDe(juego, d) === clave) ?? null;
    if (!dato) {
      borrador = {
        clave: null,
        id: `propio-${crypto.randomUUID()}`,
        nombre: "",
        tematica: "",
        textos: juego === "subasta" || juego === "precios" ? [""] : juego === "mimica" || juego === "vetadas" ? ["", "", ""] : ["", "", "", "", ""]
      };
      return;
    }
    borrador = borradorDe(dato, clave);
  }

  function borradorDe(dato: Dato, clave: string | null): Borrador {
    return {
      clave,
      id: "id" in dato ? dato.id : "",
      nombre: nombreDe(dato),
      tematica: dato.tematica,
      textos:
        "respuestas" in dato
          ? [respuestasATexto(dato.respuestas)]
          : "palabras" in dato
            ? (["1", "2", "3"] as const).map((n) => palabrasATexto(dato.palabras[n]))
            : "tarjetas" in dato
              ? [1, 2, 3].map((n) => tarjetasATexto(dato.tarjetas.filter((t) => t.dificultad === n)))
              : "objetos" in dato
                ? [objetosATexto(dato.objetos)]
                : (["1", "2", "3", "4", "5"] as const).map((n) => cartasATexto(dato.alturas[n]))
    };
  }

  // ---- Crear con IA: lo que llega se abre en el formulario, para revisarlo antes de guardar ----
  const EDADES: { valor: Edad; texto: string }[] = [
    { valor: "todos", texto: "Toda la familia" },
    { valor: "jovenes", texto: "De 10 a 14 años" },
    { valor: "infantil", texto: "De 6 a 9 años" }
  ];
  let ia = $state<{ nombre: string; tematica: string; edad: Edad } | null>(null);
  let pidiendo = $state(false);
  let llegadas = $state(0);
  let errorIA = $state("");

  async function abrirIA() {
    mensaje = "";
    errorIA = "";
    if (!puente) return;
    if (!(await puente.estadoIA()).hayClave) {
      errorIA = "Para usar la IA, guarda primero tu clave en Preguntas → Crear con IA.";
    }
    ia = { nombre: "", tematica: "", edad: "todos" };
  }

  async function pedirIA(evento: SubmitEvent) {
    evento.preventDefault();
    if (!puente || !ia || !ia.nombre.trim()) return;
    const nombre = ia.nombre.trim().slice(0, 60);
    const tematica = ia.tematica.trim() || nombre.toLowerCase();
    // Lo que ya hay con ese nombre, para que no lo repita
    const existente = filas.find((f) => normalizar(f.nombre) === normalizar(nombre));
    const evitar = existente ? textoAPalabras(abrirSinMostrar(existente.clave)).slice(0, 300) : [];
    pidiendo = true;
    llegadas = 0;
    errorIA = "";
    const quitar = puente.alAvanzarIA((lista) => (llegadas = lista.length));
    const r = await puente.pedirJuegoIA({ juego, tema: nombre, edad: ia.edad, evitar });
    quitar();
    pidiendo = false;
    if (!r.bien) {
      errorIA = ERRORES[r.error];
      return;
    }
    const dato = convertirRespuestaIA(juego, r.lista, nombre, tematica, () => `ia-${crypto.randomUUID()}`);
    if (!dato) {
      errorIA = "Lo que ha escrito la IA no ha pasado la revisión. Prueba otra vez o con un tema más amplio.";
      return;
    }
    ia = null;
    borrador = borradorDe(dato, null);
    problema = "";
    mensaje = `Hecho (unos ${costeDe(r.uso).toLocaleString("es-ES", { style: "currency", currency: "USD", maximumFractionDigits: 3 })}). Revísalo y pulsa Guardar.`;
  }

  /** El texto de un elemento, una línea por respuesta o palabra, para pedirle a la IA que no lo repita. */
  function abrirSinMostrar(clave: string): string {
    const dato = [...($propios[juego] as Dato[]), ...delJuego(juego)].find((d) => claveDe(juego, d) === clave);
    if (!dato) return "";
    if ("respuestas" in dato) return dato.respuestas.map((r) => (typeof r === "string" ? r : r[0])).join("\n");
    if ("palabras" in dato) return Object.values(dato.palabras).flat().join("\n");
    if ("tarjetas" in dato) return dato.tarjetas.map((t) => t.palabra).join("\n");
    if ("objetos" in dato) return dato.objetos.map((o) => o.objeto).join("\n");
    return Object.values(dato.alturas).flat().map(([, r]) => r).join("\n");
  }

  function construir(b: Borrador): Dato {
    const tematica = b.tematica.trim() || TEMATICA_GENERAL;
    const nombre = b.nombre.trim();
    if (juego === "subasta") return { id: b.id, tema: nombre, tematica, respuestas: textoARespuestas(b.textos[0]!) };
    if (juego === "mimica") {
      const palabras: GrupoGuardado["palabras"] = {};
      b.textos.forEach((t, i) => {
        const lista = textoAPalabras(t);
        if (lista.length > 0) palabras[String(i + 1) as "1"] = lista;
      });
      return { categoria: nombre, tematica, palabras };
    }
    if (juego === "vetadas") {
      const tarjetas: VetadasGuardadas["tarjetas"] = b.textos.flatMap((t, i) =>
        textoATarjetas(t).map((x) => ({ ...x, dificultad: (i + 1) as 1 | 2 | 3 }))
      );
      return { categoria: nombre, tematica, tarjetas };
    }
    if (juego === "precios") return { categoria: nombre, tematica, objetos: textoAObjetos(b.textos[0]!) };
    const alturas = Object.fromEntries(b.textos.map((t, i) => [String(i + 1), textoACartas(t)])) as CategoriaGuardada["alturas"];
    return { categoria: nombre, tematica, alturas };
  }

  async function guardar(evento: SubmitEvent) {
    evento.preventDefault();
    if (!borrador) return;
    const dato = construir(borrador);
    const fallo = problemaDe(juego, dato as never);
    if (fallo) {
      problema = `${conMayuscula(fallo)}.`;
      return;
    }
    const clave = claveDe(juego, dato);
    const otros = ($propios[juego] as Dato[]).filter((d) => claveDe(juego, d) !== borrador!.clave);
    // Un nombre nuevo no puede pisar otra categoría tuya
    if (borrador.clave !== clave && otros.some((d) => claveDe(juego, d) === clave)) {
      problema = `Ya tienes una categoría que se llama «${nombreDe(dato)}».`;
      return;
    }
    if (await taller.guardar(juego, [...otros, dato] as never)) {
      mensaje = `«${nombreDe(dato)}» guardado.`;
      borrador = null;
    } else problema = "No se ha podido guardar. Prueba otra vez.";
  }

  async function quitar(fila: Fila) {
    const resto = ($propios[juego] as Dato[]).filter((d) => claveDe(juego, d) !== fila.clave);
    if (await taller.guardar(juego, resto as never)) {
      mensaje = fila.origen === "corregido" ? `«${fila.nombre}» vuelve a estar como en el juego.` : `«${fila.nombre}», borrado.`;
    } else mensaje = "No se ha podido guardar. Prueba otra vez.";
  }

  async function exportar() {
    if (!puente) return;
    const suyos = $propios[juego];
    if (suyos.length === 0) {
      mensaje = `No tienes ${QUE[juego][1]} propios de ${NOMBRES[juego]} que exportar.`;
      return;
    }
    const r = await puente.exportarContenido(juego, NOMBRES[juego], { [juego]: suyos });
    mensaje = r === "guardado" ? "Exportado." : r === "error" ? "No se ha podido exportar." : "";
  }

  async function importar() {
    if (!puente) return;
    const leido = await puente.importarContenido(juego);
    if (!leido) return;
    const lista = (leido.datos as Partial<JuegosPropios> | null)?.[juego];
    const { propios: buenos, descartados } = revisarPropios({ [juego]: lista });
    const nuevos = buenos[juego] as Dato[];
    if (nuevos.length === 0) {
      mensaje = `«${leido.archivo}» no tiene ${QUE[juego][1]} de ${NOMBRES[juego]} que se puedan usar.`;
      return;
    }
    const juntos = anadirPropios($propios[juego] as never, nuevos as never, juego);
    if (!(await taller.guardar(juego, juntos))) {
      mensaje = "No se ha podido guardar lo importado.";
      return;
    }
    const fuera = descartados > 0 ? ` ${contar(descartados, "no valía", "no valían")}.` : "";
    mensaje = `Importados: ${contar(nuevos.length, QUE[juego][0], QUE[juego][1])}.${fuera}`;
  }

  const ETIQUETAS: Record<JuegoPropio, string[]> = {
    subasta: ["Respuestas: una por línea. Si vale de varias formas, sepáralas con « / » (Blancanieves / Blanca Nieves)."],
    mimica: ["Fáciles (una por línea)", "Medias", "Difíciles"],
    vetadas: [
      "Fáciles: una por línea, «palabra: vetada, vetada, vetada» (de 3 a 5 vetadas)",
      "Medias",
      "Difíciles"
    ],
    precios: ["Cartas: una por línea, «qué | pista | cifra unidad» o «qué | cifra unidad» (Una lavadora | 450 €, Huesos de un adulto | 206 huesos, Llegada de Colón a América | ¿En qué año? | 1492)"],
    alturas: NOMBRES_ALTURA.map((n, i) => `${n} (${i + 1} ${i ? "puntos" : "punto"}): una por línea, «pregunta | respuesta»`)
  };
</script>

<section class="editor" aria-labelledby="titulo-taller">
  <header class="editor__cabecera">
    <h1 class="editor__titulo" id="titulo-taller">Temas y palabras</h1>
    <button class="btn btn--menor" type="button" onclick={importar} disabled={!puente || borrador !== null}>Importar</button>
    <button class="btn btn--menor" type="button" onclick={exportar} disabled={!puente || borrador !== null}>Exportar</button>
    <button class="btn btn--menor" type="button" onclick={abrirIA} disabled={!puente || borrador !== null || ia !== null}>
      Crear con IA
    </button>
    <button class="btn btn--menor" type="button" onclick={volver}>Volver</button>
  </header>

  {#if $aviso}
    <p class="editor__aviso">{$aviso}</p>
  {/if}

  <div class="letras taller__juegos" role="group" aria-label="Juego">
    {#each Object.entries(NOMBRES) as [clave, nombre] (clave)}
      <button
        class="btn btn--menor"
        type="button"
        aria-pressed={juego === clave}
        disabled={borrador !== null || ia !== null}
        onclick={() => {
          juego = clave as JuegoPropio;
          mensaje = "";
        }}>{nombre}</button
      >
    {/each}
  </div>
  <p class="editor__mensaje" role="status">{mensaje}</p>

  {#if ia}
    <form class="taller__formulario" autocomplete="off" onsubmit={pedirIA}>
      <label>
        {juego === "subasta" ? "Tema para pujar («Ríos de España», «Canciones del verano»)" : "Categoría («Mi pueblo», «Dinosaurios»)"}
        <input class="campo__entrada" maxlength="60" bind:value={ia.nombre} disabled={pidiendo} {@attach (e) => e.focus()} />
      </label>
      <label>
        Temática (vacía: la misma que el nombre)
        <input class="campo__entrada" maxlength="60" bind:value={ia.tematica} disabled={pidiendo} />
      </label>
      <label>
        Para
        <select class="campo__entrada" bind:value={ia.edad} disabled={pidiendo}>
          {#each EDADES as edad (edad.valor)}
            <option value={edad.valor}>{edad.texto}</option>
          {/each}
        </select>
      </label>
      <p class="revisar__aviso">
        Se envía solo el nombre, la temática y la edad. La IA puede equivocarse: lo revisas antes de guardarlo.
      </p>
      <p class="ia__error" role="alert">{errorIA}</p>
      {#if pidiendo}
        <p role="status">Escribiendo… {llegadas > 0 ? contar(llegadas, "listo", "listos") : ""}</p>
      {/if}
      <div class="revisar__botones">
        <button
          class="btn btn--menor"
          type="button"
          onclick={() => {
            if (pidiendo) puente?.cancelarIA();
            else ia = null;
          }}>{pidiendo ? "Parar" : "Cancelar"}</button
        >
        <button class="btn btn--menor" type="submit" disabled={pidiendo || !ia.nombre.trim()}>Pedírselo a la IA</button>
      </div>
    </form>
  {:else if borrador}
    <form class="taller__formulario" autocomplete="off" onsubmit={guardar}>
      <label>
        {juego === "subasta" ? "Tema (lo que se puja: «Películas de Disney»)" : "Categoría"}
        <input class="campo__entrada" maxlength="100" bind:value={borrador.nombre} {@attach (e) => e.focus()} />
      </label>
      <label>
        Temática (para elegirla al preparar la partida; vacía, General)
        <input class="campo__entrada" maxlength="60" bind:value={borrador.tematica} />
      </label>
      {#each borrador.textos as _, i (i)}
        <label>
          {ETIQUETAS[juego][i]}
          <textarea class="campo__entrada taller__texto" rows={juego === "subasta" ? 12 : 4} bind:value={borrador.textos[i]}
          ></textarea>
        </label>
      {/each}
      <p class="ia__error" role="alert">{problema}</p>
      <div class="revisar__botones">
        <button class="btn btn--menor" type="button" onclick={() => (borrador = null)}>Cancelar</button>
        <button class="btn btn--menor" type="submit">Guardar</button>
      </div>
    </form>
  {:else}
    <p>
      <button class="btn btn--menor" type="button" onclick={() => abrir(null)}>
        {juego === "subasta" ? "Nuevo tema" : "Nueva categoría"}
      </button>
    </p>
    <ul class="filas">
      {#each filas as fila (fila.origen + fila.clave)}
        <li class="fila fila--partida" data-origen={fila.origen === "juego" ? "juego" : "propia"}>
          <span class="fila__texto">
            <strong>{fila.nombre}</strong>
            <span>
              {conMayuscula(fila.tematica)} · {fila.detalle} · {fila.origen === "juego"
                ? "Del juego"
                : fila.origen === "corregido"
                  ? "Corregido por ti"
                  : "Tuyo"}
            </span>
          </span>
          <button class="enlace" type="button" onclick={() => abrir(fila.clave)}>
            {fila.origen === "juego" ? "Corregir" : "Editar"}
          </button>
          {#if fila.origen !== "juego"}
            <button class="enlace" type="button" onclick={() => quitar(fila)}>
              {fila.origen === "corregido" ? "Deshacer" : "Borrar"}
            </button>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>
