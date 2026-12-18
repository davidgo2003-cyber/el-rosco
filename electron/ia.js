// Preguntas con IA. Es lo único del juego que usa internet, y solo cuando se pide.
// La clave nunca sale de este proceso: la interfaz la envía una vez y no puede leerla.
const Anthropic = require("@anthropic-ai/sdk");
const { app, safeStorage, shell } = require("electron");
const fs = require("node:fs/promises");
const path = require("node:path");
const { conReintentos } = require("./almacen");
const { PUESTOS } = require("./futbolistas");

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

const INSTRUCCIONES_FUTBOL = `Escribes pistas para un juego familiar de fútbol en español de España: para cada puesto hay una pista y la persona tiene que adivinar al futbolista.

Reglas de cada futbolista:
- Solo fútbol masculino.
- "puesto": el que se pide. Tiene que ser el puesto habitual en el que se le recuerda; los laterales y extremos, en su banda.
- "nombre": nombre y apellido, o el apodo por el que todo el mundo le conoce, de 40 caracteres como mucho.
- "alternativas": otras formas de llamarle que también valen, sobre todo el apellido solo. Lista vacía si no hay.
- "pista": una frase de 110 caracteres como mucho, que se entienda al oírla una sola vez y que lleve a un único futbolista. No puede contener su nombre, su apellido ni su apodo.
- "dificultad": 1 muy conocido, 2 para aficionados, 3 para expertos.

Las pistas cuentan hechos comprobables que ya no pueden cambiar: un título con su año, un gol recordado, un premio, los equipos de su carrera. Nunca dónde juega ahora, ni récords que se puedan batir, ni opiniones. Los datos tienen que ser ciertos: si no estás seguro de un año, un equipo o un resultado, no lo pongas, y si dudas del futbolista, elige otro. Todos tienen relación con el tema y ninguno se repite. El contenido es apto para todos los públicos.`;

const ESQUEMA_FUTBOL = {
  type: "object",
  properties: {
    futbolistas: {
      type: "array",
      items: {
        type: "object",
        properties: {
          puesto: { type: "string", enum: PUESTOS },
          nombre: { type: "string" },
          alternativas: { type: "array", items: { type: "string" } },
          pista: { type: "string" },
          dificultad: { type: "integer", enum: [1, 2, 3] }
        },
        required: ["puesto", "nombre", "alternativas", "pista", "dificultad"],
        additionalProperties: false
      }
    }
  },
  required: ["futbolistas"],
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

function esPeticionFutbol(p) {
  return (
    p !== null &&
    typeof p === "object" &&
    esTexto(p.tema, 30) &&
    Object.hasOwn(NIVELES, p.nivel) &&
    Array.isArray(p.puestos) &&
    p.puestos.length > 0 &&
    p.puestos.length <= 13 &&
    p.puestos.every((x) => PUESTOS.includes(x)) &&
    sonTextos(p.evitar, 500, 100) &&
    sonTextos(p.correcciones, 50, 600)
  );
}

function redactarFutbol({ tema, nivel, puestos, evitar, correcciones }) {
  return [
    `Tema: ${tema}`,
    `Dificultad: ${NIVELES[nivel].replace("todas", "todos")}.`,
    `Escribe exactamente un futbolista para cada uno de estos puestos, en este orden: ${puestos.join(", ")}.`,
    evitar.length > 0 && `No uses a estos, que ya están: ${evitar.join(", ")}.`,
    correcciones.length > 0 && `En un intento anterior fallaron estos. Escribe otros, o la pista sin esos problemas:\n${correcciones.join("\n")}`
  ]
    .filter(Boolean)
    .join("\n");
}

const COMUNES = `Escribes contenido para un juego familiar en español de España. Todo es apto para todos los públicos, sin marcas ni personajes con dueño salvo como respuesta de un tema que trate de ellos. Los datos tienen que ser ciertos: si dudas de algo, no lo pongas.`;

const INSTRUCCIONES_JUEGOS = {
  subasta: `${COMUNES}

Juego: La Subasta. Los equipos pujan cuántas respuestas de un tema son capaces de decir en voz alta y después las dicen.
- Devuelve un solo tema: "tema" es el título, con la idea que se pide («Películas de animación de Disney»).
- "respuestas": entre 25 y 40, todas indiscutibles y distintas, de lo más conocido a lo menos. Cada una con su forma más habitual en "respuesta" y, en "alternativas", otras formas que también valen (apellido solo, nombre en otra lengua). Lista vacía si no hay.`,
  mimica: `${COMUNES}

Juego: Mímica. Alguien representa una palabra sin hablar y su equipo la adivina.
- "palabras": 30 palabras o expresiones cortas (hasta tres palabras) de la categoría, que se puedan representar con gestos. Sin repetidas.
- "dificultad": 1 muy fácil de representar, 2 media, 3 difícil. Más o menos un tercio de cada.`,
  alturas: `${COMUNES}

Juego: Cinco alturas. Un tablero de categorías con cinco alturas de dificultad: 1 fácil, 2 medio, 3 difícil, 4 muy difícil y 5 extremo.
- "cartas": exactamente 3 por altura (15 en total), todas de la categoría.
- "pregunta": una pregunta de 160 caracteres como mucho, que se entienda al oírla una vez y que tenga una única respuesta. No puede contener la respuesta.
- "respuesta": corta, de 40 caracteres como mucho.
- La dificultad tiene que subir de verdad de una altura a la siguiente.`,
  vetadas: `${COMUNES}

Juego: Palabras vetadas. Alguien explica una palabra a su equipo sin poder decir otras cuatro, las vetadas.
- "tarjetas": 24 tarjetas de la categoría, sin palabras repetidas. "palabra": una palabra o expresión corta (hasta tres palabras).
- "vetadas": exactamente 4, las que más ayudarían a explicarla. Ninguna puede ser la propia palabra ni repetirse.
- "dificultad": 1 fácil de explicar, 2 media, 3 difícil. Más o menos un tercio de cada.`,
  precios: `${COMUNES}

Juego: Sin pasarse. Sale algo que se puede contar o medir y los equipos dicen una cifra; gana quien más se acerca sin pasarse.
- "objetos": 20 cartas de la categoría. Pueden ser precios o cualquier otra cifra exacta y que no cambie: cuántos huesos tiene el cuerpo, metros de una montaña, en qué año pasó algo, patas de un animal... Elige lo que mejor encaje con la categoría y, si cabe, mezcla.
- "objeto": lo que hay que adivinar, dicho sin pregunta («Un kilo de manzanas», «Huesos del cuerpo de un adulto», «Llegada de Colón a América»). "pista": un detalle corto que ayuda («En el supermercado», «¿En qué año?»), o vacía.
- "cifra": un número entero. Un precio, el habitual en España hoy en euros redondeados; cualquier otra, un dato comprobado, nunca un récord que se pueda batir ni algo que dependa del año en curso. Si no hay una cifra clara, no pongas esa carta.
- "unidad": lo que va detrás de la cifra («€», «huesos», «metros», «km/h»); vacía si es un año.`
};

const ESQUEMAS_JUEGOS = {
  subasta: {
    type: "object",
    properties: {
      tema: { type: "string" },
      respuestas: {
        type: "array",
        items: {
          type: "object",
          properties: { respuesta: { type: "string" }, alternativas: { type: "array", items: { type: "string" } } },
          required: ["respuesta", "alternativas"],
          additionalProperties: false
        }
      }
    },
    required: ["tema", "respuestas"],
    additionalProperties: false
  },
  mimica: {
    type: "object",
    properties: {
      palabras: {
        type: "array",
        items: {
          type: "object",
          properties: { palabra: { type: "string" }, dificultad: { type: "integer", enum: [1, 2, 3] } },
          required: ["palabra", "dificultad"],
          additionalProperties: false
        }
      }
    },
    required: ["palabras"],
    additionalProperties: false
  },
  alturas: {
    type: "object",
    properties: {
      cartas: {
        type: "array",
        items: {
          type: "object",
          properties: {
            altura: { type: "integer", enum: [1, 2, 3, 4, 5] },
            pregunta: { type: "string" },
            respuesta: { type: "string" }
          },
          required: ["altura", "pregunta", "respuesta"],
          additionalProperties: false
        }
      }
    },
    required: ["cartas"],
    additionalProperties: false
  },
  vetadas: {
    type: "object",
    properties: {
      tarjetas: {
        type: "array",
        items: {
          type: "object",
          properties: {
            palabra: { type: "string" },
            vetadas: { type: "array", items: { type: "string" } },
            dificultad: { type: "integer", enum: [1, 2, 3] }
          },
          required: ["palabra", "vetadas", "dificultad"],
          additionalProperties: false
        }
      }
    },
    required: ["tarjetas"],
    additionalProperties: false
  },
  precios: {
    type: "object",
    properties: {
      objetos: {
        type: "array",
        items: {
          type: "object",
          properties: { objeto: { type: "string" }, pista: { type: "string" }, cifra: { type: "integer" }, unidad: { type: "string" } },
          required: ["objeto", "pista", "cifra", "unidad"],
          additionalProperties: false
        }
      }
    },
    required: ["objetos"],
    additionalProperties: false
  }
};

/** Petición de un juego con contenidos propios: el tema, para quién y lo que ya hay. */
const esPeticionJuego = (juego) => (p) =>
  p !== null &&
  typeof p === "object" &&
  p.juego === juego &&
  esTexto(p.tema, 60) &&
  Object.hasOwn(EDADES, p.edad) &&
  sonTextos(p.evitar, 300, 120);

const redactarJuego = ({ tema, edad, evitar }) =>
  [
    `Tema o categoría: ${tema}`,
    `Para: ${EDADES[edad]}.`,
    evitar.length > 0 && `Ya existe esto, no lo repitas: ${evitar.join(", ")}.`
  ]
    .filter(Boolean)
    .join("\n");

const encargoDe = (juego, campo, avance) => ({
  esPeticion: esPeticionJuego(juego),
  redactar: redactarJuego,
  instrucciones: INSTRUCCIONES_JUEGOS[juego],
  esquema: ESQUEMAS_JUEGOS[juego],
  campo,
  avance
});

/** Qué se le pide a la IA para cada juego. */
const ENCARGOS = {
  rosco: {
    esPeticion,
    redactar,
    instrucciones: INSTRUCCIONES,
    esquema: ESQUEMA,
    campo: "preguntas",
    avance: /"letra"\s*:\s*"(\p{Lu})"/gu
  },
  futbol: {
    esPeticion: esPeticionFutbol,
    redactar: redactarFutbol,
    instrucciones: INSTRUCCIONES_FUTBOL,
    esquema: ESQUEMA_FUTBOL,
    campo: "futbolistas",
    avance: /"puesto"\s*:\s*"([^"]+)"/gu
  },
  subasta: encargoDe("subasta", null, /"respuesta"\s*:\s*"([^"]+)"/gu),
  mimica: encargoDe("mimica", "palabras", /"palabra"\s*:\s*"([^"]+)"/gu),
  alturas: encargoDe("alturas", "cartas", /"respuesta"\s*:\s*"([^"]+)"/gu),
  vetadas: encargoDe("vetadas", "tarjetas", /"palabra"\s*:\s*"([^"]+)"/gu),
  precios: encargoDe("precios", "objetos", /"objeto"\s*:\s*"([^"]+)"/gu)
};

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

  async function pedir(encargo, peticion) {
    const fallo = (error) => ({ bien: false, error });
    if (!encargo.esPeticion(peticion)) return fallo("peticion");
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
          output_config: { effort: "medium", format: { type: "json_schema", schema: encargo.esquema } },
          // Si el modelo rechaza una petición por error, la atiende otro
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          system: encargo.instrucciones,
          messages: [{ role: "user", content: encargo.redactar(peticion) }]
        },
        { signal: control.signal }
      );

      let vistas = 0;
      respuesta.on("text", (_trozo, texto) => {
        const llegadas = [...texto.matchAll(encargo.avance)].map((c) => c[1]);
        if (llegadas.length === vistas) return;
        vistas = llegadas.length;
        avisarAvance(llegadas);
      });

      const mensaje = await respuesta.finalMessage();
      if (mensaje.stop_reason === "refusal") return fallo("rechazo");
      if (mensaje.stop_reason === "max_tokens") return fallo("respuesta");

      const texto = mensaje.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
      let lista;
      try {
        // Sin campo, la respuesta entera es un objeto (un tema de La Subasta)
        const leido = JSON.parse(texto);
        lista = encargo.campo ? leido[encargo.campo] : [leido];
      } catch {
        return fallo("respuesta");
      }
      if (!Array.isArray(lista)) return fallo("respuesta");
      const { input_tokens: entrada, output_tokens: salida } = mensaje.usage;
      return { bien: true, lista, uso: { entrada, salida } };
    } catch (error) {
      return fallo(control.signal.aborted ? "cancelado" : codigoDe(error));
    } finally {
      enCurso = null;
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

    /** Una pregunta por letra. Lo que llega se revisa en la interfaz, como al importar. */
    pedirPreguntas: (peticion) => pedir(ENCARGOS.rosco, peticion),
    /** Un futbolista por puesto. */
    pedirFutbolistas: (peticion) => pedir(ENCARGOS.futbol, peticion),
    /** Un tema de La Subasta, una categoría de Mímica o una de Cinco alturas. */
    pedirJuego: (peticion) =>
      ["subasta", "mimica", "alturas", "vetadas", "precios"].includes(peticion?.juego)
        ? pedir(ENCARGOS[peticion.juego], peticion)
        : Promise.resolve({ bien: false, error: "peticion" }),

    cancelar: () => enCurso?.abort(),
    abrirConsola: () => shell.openExternal(CONSOLA)
  };
}

module.exports = { crearIA };
