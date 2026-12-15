// Preguntas con IA. Es lo único del juego que usa internet, y solo cuando se pide.
// La clave nunca sale de este proceso: la interfaz la envía una vez y no puede leerla.
const Anthropic = require("@anthropic-ai/sdk");
const { app, safeStorage, shell } = require("electron");
const fs = require("node:fs/promises");
const path = require("node:path");
const { conReintentos } = require("./preguntas");

const MODELO = "claude-opus-5-5";
const CONSOLA = "https://platform.claude.com/settings/keys";
const LETRAS = [..."ABCDEFGHIJLMNÑOPQRSTUVXYZ"];

const EDADES = {
  infantil: "niños de 6 a 9 años: palabras que ya conocen y definiciones muy sencillas",
  jovenes: "chicos y chicas de 10 a 14 años",
  todos: "una familia con adultos"
};
const NIVELES = {
  facil: "todas de dificultad 1",
  mezclado: "reparte las dificultades 1, 2 y 3 a partes parecidas",
  dificil: "todas de dificultad 2 o 3"
};

const INSTRUCCIONES = `Escribes preguntas para un juego familiar de rosco en español de España: para cada letra hay una definición y la persona tiene que adivinar la palabra.

Reglas de cada pregunta:
- "tipo": "empieza" si la respuesta empieza por la letra, o "contiene" si solo la lleva dentro. Prefiere "empieza". Usa "contiene" cuando la temática no tenga una buena palabra que empiece por la letra; es lo normal en Ñ, Q, X e Y.
- Las tildes no cuentan, pero la Ñ y la N son letras distintas. La respuesta y todas las alternativas tienen que cumplir la pista.
- "respuesta": una palabra o un nombre corto, de 40 caracteres como mucho y sin artículo delante. Si es una persona o un personaje, usa el nombre por el que se le conoce y que cumpla la pista.
- "alternativas": otras formas igual de correctas que cumplan la pista (sinónimos, femenino, otra grafía). Lista vacía si no hay.
- "definicion": una frase clara de 110 caracteres como mucho, que se entienda al oírla una sola vez y que lleve a una única respuesta. No puede contener la respuesta ni palabras de su familia.
- "dificultad": 1 fácil, 2 media, 3 difícil.

Los datos tienen que ser ciertos: si no estás seguro de uno, elige otra palabra. Todas las preguntas tratan de la temática y ninguna respuesta se repite. El contenido es apto para todos los públicos.`;

const ESQUEMA = {
  type: "object",
  properties: {
    preguntas: {
      type: "array",
      items: {
        type: "object",
        properties: {
          letra: { type: "string", enum: LETRAS },
          tipo: { type: "string", enum: ["empieza", "contiene"] },
          respuesta: { type: "string" },
          alternativas: { type: "array", items: { type: "string" } },
          definicion: { type: "string" },
          dificultad: { type: "integer", enum: [1, 2, 3] }
        },
        required: ["letra", "tipo", "respuesta", "alternativas", "definicion", "dificultad"],
        additionalProperties: false
      }
    }
  },
  required: ["preguntas"],
  additionalProperties: false
};

const esTexto = (valor, maximo) => typeof valor === "string" && valor.trim() !== "" && valor.length <= maximo;
const sonTextos = (valor, cuantos, maximo) =>
  Array.isArray(valor) && valor.length <= cuantos && valor.every((t) => esTexto(t, maximo));

function esPeticion(p) {
  return (
    p !== null &&
    typeof p === "object" &&
    esTexto(p.tematica, 30) &&
    Object.hasOwn(EDADES, p.edad) &&
    Object.hasOwn(NIVELES, p.nivel) &&
    Array.isArray(p.letras) &&
    p.letras.length > 0 &&
    new Set(p.letras).size === p.letras.length &&
    p.letras.every((l) => LETRAS.includes(l)) &&
    sonTextos(p.evitar, 500, 100) &&
    sonTextos(p.correcciones, 50, 600)
  );
}

function redactar({ tematica, edad, nivel, letras, evitar, correcciones }) {
  return [
    `Temática: ${tematica}`,
    `Para: ${EDADES[edad]}.`,
    `Dificultad: ${NIVELES[nivel]}.`,
    `Escribe exactamente una pregunta para cada una de estas letras, en este orden: ${letras.join(", ")}.`,
    evitar.length > 0 && `No uses estas respuestas, que ya existen: ${evitar.join(", ")}.`,
    correcciones.length > 0 && `En un intento anterior fallaron estas. Escribe otras sin esos problemas:\n${correcciones.join("\n")}`
  ]
    .filter(Boolean)
    .join("\n");
}

/** Traduce un error del SDK a un código que la interfaz sabe explicar. */
function codigoDe(error) {
  if (error instanceof Anthropic.APIUserAbortError) return "cancelado";
  if (error instanceof Anthropic.APIConnectionError) return "conexion";
  if (error instanceof Anthropic.APIError) {
    // El límite de gasto llega como un 429, igual que pedir demasiado rápido
    if (/spend_limit/.test(error.errorCode ?? "")) return "saldo";
    if (error.status === 401 || error.type === "authentication_error") return "clave";
    if (error.status === 402 || error.type === "billing_error") return "saldo";
    if (error.status === 403 || error.status === 404) return "permiso";
    if (error.status === 429 || error.type === "rate_limit_error") return "limite";
    if (error.status === 400) return "peticion";
  }
  return "servicio";
}

function crearIA(avisarAvance) {
  const ruta = path.join(app.getPath("userData"), "clave-ia.bin");
  // Instalado, siempre la dirección oficial: una variable de entorno no puede desviar la clave
  const direccion = app.isPackaged ? "https://api.anthropic.com" : process.env.ANTHROPIC_BASE_URL;
  let enCurso = null;

  const crearCliente = (clave) => new Anthropic({ apiKey: clave, baseURL: direccion, logLevel: "off" });

  async function leerClave() {
    try {
      return safeStorage.decryptString(await fs.readFile(ruta));
    } catch {
      return null;
    }
  }

  return {
    async estado() {
      return { hayClave: (await leerClave()) !== null, sePuedeGuardar: safeStorage.isEncryptionAvailable() };
    },

    /** Comprueba la clave, sin gastar nada, y la guarda cifrada. Devuelve null o el código del error. */
    async guardarClave(texto) {
      const clave = typeof texto === "string" ? texto.trim() : "";
      if (!/^sk-ant-[\w-]{10,300}$/.test(clave)) return "formato";
      if (!safeStorage.isEncryptionAvailable()) return "cifrado";
      try {
        await crearCliente(clave).models.retrieve(MODELO, {}, { timeout: 15_000, maxRetries: 1 });
      } catch (error) {
        return codigoDe(error);
      }
      try {
        await conReintentos(() => fs.writeFile(ruta, safeStorage.encryptString(clave)));
        return null;
      } catch {
        return "cifrado";
      }
    },

    borrarClave: () => conReintentos(() => fs.rm(ruta, { force: true })),

    /** Pide una pregunta por letra. Lo que llega se revisa en la interfaz, como al importar. */
    async pedirPreguntas(peticion) {
      const fallo = (error) => ({ bien: false, error });
      if (!esPeticion(peticion)) return fallo("peticion");
      if (enCurso) return fallo("ocupado");

      const control = new AbortController();
      enCurso = control;
      try {
        const clave = await leerClave();
        if (clave === null) return fallo("clave");

        const respuesta = crearCliente(clave).beta.messages.stream(
          {
            model: MODELO,
            max_tokens: 32_000,
            output_config: { effort: "medium", format: { type: "json_schema", schema: ESQUEMA } },
            // Si el modelo rechaza una petición por error, la atiende otro
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default",
            system: INSTRUCCIONES,
            messages: [{ role: "user", content: redactar(peticion) }]
          },
          { signal: control.signal }
        );

        let vistas = 0;
        respuesta.on("text", (_trozo, texto) => {
          const letras = [...texto.matchAll(/"letra"\s*:\s*"(\p{Lu})"/gu)].map((c) => c[1]);
          if (letras.length === vistas) return;
          vistas = letras.length;
          avisarAvance(letras);
        });

        const mensaje = await respuesta.finalMessage();
        if (mensaje.stop_reason === "refusal") return fallo("rechazo");
        if (mensaje.stop_reason === "max_tokens") return fallo("respuesta");

        const texto = mensaje.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
        let preguntas;
        try {
          preguntas = JSON.parse(texto).preguntas;
        } catch {
          return fallo("respuesta");
        }
        if (!Array.isArray(preguntas)) return fallo("respuesta");
        const { input_tokens: entrada, output_tokens: salida } = mensaje.usage;
        return { bien: true, preguntas, uso: { entrada, salida } };
      } catch (error) {
        return fallo(control.signal.aborted ? "cancelado" : codigoDe(error));
      } finally {
        enCurso = null;
      }
    },

    cancelar: () => enCurso?.abort(),
    abrirConsola: () => shell.openExternal(CONSOLA)
  };
}

module.exports = { crearIA };
