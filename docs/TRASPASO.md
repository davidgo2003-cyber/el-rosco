# Traspaso del proyecto Sabelotodo

Documento para la sesión de Claude Code que continúa el desarrollo desde otra suscripción. Escrito el 17 de diciembre de 2026, con el repositorio en el commit `bd396ab` («Pulsadores: el más rápido contesta, con móviles o teclado»).

**Ninguna conversación anterior viaja con el proyecto.** Todo lo que hace falta saber está en el repositorio: este archivo, `CLAUDE.md` y el historial de Git.

---

## 1. Acceso

| Qué | Dónde |
| --- | --- |
| Repositorio | https://github.com/davidgo2003-cyber/el-rosco (público, rama `main`) |
| Carpeta en el PC de David | `C:\rosco` |
| Propietario | David (`davidgo2003-cyber`). Solo él aprueba commits y pushes |
| Node.js | `^22.12.0` o `>=24` (campo `engines` de `package.json`) |

### Si se trabaja en el mismo PC (lo normal)

Git ya está configurado y con sesión en GitHub. Basta con abrir `C:\rosco` en Claude Code.

### Si se trabaja en otro ordenador

```powershell
git clone https://github.com/davidgo2003-cyber/el-rosco.git C:\rosco
cd C:\rosco
git config --global user.name "David"
git config --global user.email "<correo de la cuenta de GitHub de David>"
npm ci
```

El primer `git push` abre una ventana para iniciar sesión en GitHub con la cuenta `davidgo2003-cyber`. Si responde «Repository not found» siendo el repo correcto, hay otra cuenta guardada en el Administrador de credenciales de Windows (`git:https://github.com`): hay que borrarla y repetir.

### Primera comprobación obligatoria

Antes de tocar nada, comprobar que no hay trabajo sin subir del PC de David:

```powershell
git status
git fetch
git log --oneline origin/main..main
git log --oneline main..origin/main
```

Si hay cambios sin commit o commits sin subir, **preguntar a David qué hacer con ellos** antes de seguir. David menciona una versión de la Noche de concurso que en el repo todavía no aparece; puede estar en su PC sin subir.

---

## 2. Qué leer antes de empezar, en este orden

1. **Este archivo, entero.**
2. **`CLAUDE.md`**, que tiene 461 líneas y es la fuente de verdad técnica. Leer completos estos apartados:
   - «Visión», «Reglas fijas», «Forma de trabajar» y «Estado actual».
   - «Comandos», «Herramientas», «Estructura», «CSP» y «Arquitectura».
   - «Hoja de ruta», «Camino de la V1.0», «Modos nuevos elegidos por David», «Juegos nuevos pedidos por David» e «Ideas por decidir».
   - El resto (Fútbol, Puntuaciones, Mecha corta, Pulsadores, El árbol, Decorado de Navidad...) **solo al tocar ese juego o esa parte**. Para encontrarlos: `Select-String -Path CLAUDE.md -Pattern '^##'`.
3. **`README.md`**, la versión para personas: qué hace la app y cómo se usa.
4. **El historial reciente:** `git log --oneline -25`. Cada commit es un bloque terminado y aprobado.

Después de leer, **incorporar a `CLAUDE.md`** lo nuevo de este documento (apartados 4, 5 y 6): la política de pruebas en «Forma de trabajar», y los requisitos y el nuevo orden en «Camino de la V1.0». Cuando esté integrado, este archivo puede quedarse en `docs/` como registro del traspaso.

---

## 3. Mapa del repositorio

```
electron/            Proceso principal: ventanas, IPC, datos en userData, IA, servidor de móviles
  main.js            Arranque
  ventanas.js        Ventana del presentador y del concursante, atajos, monitores
  moviles.js         Servidor HTTP + EventSource en la red de casa (puertos 8765-8769)
  ia.js              Clave cifrada (safeStorage) y llamadas a la API de Claude
  vista.js, minijuegos.js   Filtran lo que puede llegar a la pantalla pública
  preload-*.js       API mínima de cada ventana
src/
  motor/             Reglas puras, sin DOM ni Electron (partida, campanadas, mecha, arbol, pulsadores)
  compartido/        Tipos y vistas que viajan entre ventanas y móviles (nunca con respuestas)
  datos/             Banco de preguntas (preguntas/*.json), futbolistas, validación, puntuaciones
  interfaz/          Componentes Svelte, estilos (estilos/decorados.css), sonidos por código
  index.html         Panel del presentador
  concursante.html   Pantalla grande (salón)
  movil.html         Página que se abre en los móviles de los jugadores
build/icon.png       Icono
compilado/, dist/    Generadas, fuera de Git
```

Tests junto a cada archivo: `*.test.ts` (Vitest).

**Tres reglas de seguridad que no se pueden romper:**

- La respuesta nunca llega a la pantalla del concursante ni a un móvil antes de tiempo (`compartido/` y `electron/vista.js` y `minijuegos.js` lo controlan).
- `Concursante.svelte`, la página del móvil y `compartido/*.ts` no importan el banco de preguntas.
- Al añadir un campo a una vista pública, hay que añadirlo también en su filtro de `electron/`.

### Comandos

| Comando | Para qué |
| --- | --- |
| `npm ci` | Instalar dependencias exactas (la primera vez o tras cambiar `package-lock.json`) |
| `npm start` | Compilar y abrir la app |
| `npx vitest run <ruta>` | **Tests de lo que se ha tocado** (uso normal; ver apartado 5) |
| `npx vitest run -t "<nombre>"` | Tests por nombre |
| `npm test` | Todos los tests (solo en los puntos de control) |
| `npm run tipos` | Comprobación de tipos de todo el proyecto (solo en los puntos de control) |
| `npm run dist` | Instalador de Windows. Más de 10 minutos; solo cuando David lo pida |

---

## 4. Dónde estamos

**Nombre:** la app se llama **Sabelotodo** (`productName`). El repositorio, la carpeta y el `name` de `package.json` siguen siendo `el-rosco`. **No cambiar `name` ni `appId`:** Electron saca de ahí la carpeta de datos (`userData`), y cambiarlos haría «desaparecer» puntuaciones, preguntas propias, futbolistas y la clave de la IA. Si algún día se cambian, hay que migrar antes esa carpeta.

**Versión:** `package.json` dice 0.9.0 (último instalador). El instalador 0.10.0 está pendiente hasta que David lo pida.

**Hecho:**

- Rosco: familiar, individual y 1 contra 1, con dos pantallas, IA, editor de preguntas, puntuaciones y estadísticas.
- Fútbol: un once por adivinar, en los mismos tres modos, con futbolistas creados con IA.
- Fase 10 (Navidad): suelo del escenario solo en partida, decorado de Navidad, 100 preguntas de Navidad, Doce campanadas y submenús.
- Equipos y perfiles, El árbol (juego navideño por equipos), Mecha corta (la bomba, con móviles) y Pulsadores (con móviles o teclado).

**Pendiente de prueba real:**

- Mecha corta y Pulsadores con varios móviles reales. David lo prueba el fin de semana del 19 de diciembre de 2026.
- Segundo monitor real (hasta ahora solo simulado).
- IA con una clave real.

**Descartado por David (no volver a proponer):** amigo invisible, móvil como panel del presentador, modo infantil y lectura con voz.

---

## 5. Nueva forma de probar (pedido por David)

El proceso iba lento porque cada cambio ejecutaba toda la batería. A partir de ahora:

1. **Mientras se desarrolla un bloque:** solo los tests de lo nuevo o lo modificado, con `npx vitest run <archivos>`. Cada cosa nueva lleva sus propios tests.
2. **No ejecutar `npm test` completo ni `npm run tipos` en cada bloque.**
3. **Puntos de control:** al cerrar una parte grande (un juego nuevo terminado, una fase, o antes de un instalador), se integra y se prueba todo: `npm test`, `npm run tipos`, `npm start` y una revisión manual con David. Si algo falla ahí, se arregla antes de seguir.
4. Avisar a David cuando se llegue a un punto de control, para que él decida si lo hace en ese momento.

El resto de la forma de trabajar no cambia: proponer el plan por bloques, esperar la aprobación, implementar, enseñar el resultado, hacer commit solo cuando David lo confirme y preguntar antes de cada push. No añadir dependencias sin preguntar. Todo en español.

---

## 6. Hacia dónde vamos: nuevo orden

**Decisión de David del 17 de diciembre de 2026: el gran rediseño de la interfaz y de la Noche de concurso se deja para el final.** Primero se termina todo lo demás.

### Etapa A: completar los juegos y lo pendiente

1. **Cerrar lo abierto:** arreglar lo que salga de la prueba con móviles reales de Mecha corta y Pulsadores.
2. **Modos nuevos elegidos por David** (todos se juegan también por separado; no programar ninguno sin sus reglas aprobadas):
   - **La Subasta:** se puja por cuántas respuestas se es capaz de dar.
   - **Desactiva la Bomba:** superar bombas con preguntas cada vez más difíciles. No es Mecha corta.
   - **Enigma:** descifrar códigos, palabras y mensajes secretos.
   - **La Intro Imposible:** reconocer canciones por un fragmento. Solo con música que tenga el usuario en su ordenador o melodías de dominio público generadas por código; **nunca canciones con derechos dentro de la app ni del repositorio**.
   - **Mímica Contrarreloj:** representar palabras y que el equipo adivine el máximo posible.
3. **Comodines del rosco** (opcionales).
4. **Después:** rosco por relevos, Vestuario (editor de futbolistas), «Cinco alturas», música ambiente por código y repetición del rosco.

### Etapa B: el gran rediseño (al final de la V1.0)

Es la mejora más grande del proyecto. **Antes de programar, prototipos para comparar y aprobación de David.** El concepto del escenario actual le gusta, pero debe mejorar mucho.

**Interfaz general:**

- **Pantalla principal** de verdad, más potente que el menú actual, con **animación de inicio** nueva.
- **Una pantalla propia para cada juego.** No se juega desde el menú como ahora: cada juego tiene su espacio, con **animación de entrada** al acceder.
- **Decorados elegibles** como hasta ahora.
- **Modo Navidad: imprescindible que siga**, con el aviso actual que propone activarlo en temporada y deja elegir.
- **Las tres pantallas con la nueva interfaz:** panel del presentador, pantalla del salón y móviles (manteniendo el estilo de móvil que ya existe, adaptado).

**Noche de concurso con formato de programa en directo.** Ahora se siente como jugar minijuegos uno detrás de otro; debe parecer un programa de televisión propio:

- Elección y **presentación de equipos o participantes**.
- **Marcador siempre visible**, con animaciones modernas y fluidas.
- **Recuento tras cada ronda.**
- **Animaciones de ganadores y de eliminados.**
- **Transiciones animadas entre pruebas**, como si fuera en directo, no «ahora esto, ahora esto otro».

**Mini mundo:**

- Un pequeño mundo visual, familiar y divertido, donde viven los juegos y se juega la Noche de concurso.
- **Debe servir también de base para el futuro modo Tablero (V2.0)**, así que su diseño tiene que pensarse para que el tablero pueda vivir dentro.
- Respeta los decorados, incluido el de Navidad.

Todo el diseño es propio: sin personajes, logotipos, músicas ni formatos reconocibles de programas reales.

### Después de la V1.0

Instalador de la V1.0, fase de pulido 1.0.x y V2.0 (modo Tablero, entre otros).

---

## 7. Primer paso de la nueva sesión

1. Hacer la comprobación del apartado 1 (trabajo sin subir).
2. Leer lo indicado en el apartado 2.
3. Integrar los apartados 4, 5 y 6 en `CLAUDE.md` y enseñar el cambio a David.
4. Proponer el siguiente bloque de la Etapa A y esperar su aprobación.
