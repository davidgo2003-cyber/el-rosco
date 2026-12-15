# El Rosco

Juego de escritorio inspirado en la prueba final del "rosco" de los concursos de TV: 25 letras en círculo y una definición por letra que hay que acertar antes de que se acabe el tiempo. Proyecto personal.

Repo: https://github.com/davidgo2003-cyber/el-rosco (rama `main`).

> Este archivo se actualiza al final de cada fase.

## Visión

Hoy es un juego familiar; debe crecer hasta ser un juego grande, con muchas opciones y una interfaz moderna, fluida e inteligente. Cada decisión técnica se piensa para escalar: más modos, más jugadores, varias pantallas, móvil como mando y preguntas generadas por IA.

## Reglas fijas

- Diseño propio. Nada de logotipos, nombres ni marcas del programa de TV.
- 25 letras, sin K ni W. Cada pregunta es "empieza por" o "contiene" (lo normal en Ñ, Q, X e Y).
- Todo en español: interfaz, comentarios, commits y comunicación.
- Funciona sin internet, salvo las funciones de IA. No se carga nada externo.
- Electron 45.4.1 y electron-builder 26.18.0, con versiones exactas.
- No ejecutar `npm audit fix --force`: los avisos vienen de herramientas de desarrollo.
- Preguntar antes de añadir cualquier dependencia.

## Forma de trabajar

1. Implementar.
2. Probar con `npm start`.
3. Enseñar el resultado.
4. Hacer commit solo cuando David lo confirme.
5. Preguntar antes de cada push.

## Estado actual

**Fase 3 terminada. Siguiente: Fase 4.** Hay sonidos, animaciones y confeti. Hay pantalla del concursante sin preguntas y modo individual. La detección y la pantalla completa en un segundo monitor real están sin probar: solo se han simulado.

El modo familiar está completo: inicio, partida y final con repaso. El banco local tiene 125 preguntas de temática "general" (5 por letra). Cada rosco es aleatorio y no repite las preguntas de la partida anterior.

Niveles: fácil (dificultad 1), mezclado (todas) y difícil (2 y 3). Los tests exigen al menos 2 preguntas por letra en cada temática y nivel. Los ajustes del inicio se pierden al cerrar la app; el silencio se recuerda (`localStorage`).

### Comandos

- `npm start`: compila y abre la app.
- `npm test`: tests del motor, las preguntas y la lógica de la interfaz (Vitest).
- `npm run tipos`: comprobación de tipos (svelte-check).
- `npm run dist`: genera el instalador NSIS y la versión portable para Windows en `dist/`. Puede tardar más de 10 minutos.

### Herramientas

Vite + TypeScript + Svelte 5, todas como `devDependencies` con versión exacta. TypeScript se queda en la 6: `svelte-check` 4.8.1 no admite la 7.0.

### Estructura

- `electron/main.js`: arranque de la app.
- `electron/ventanas.js`: las dos ventanas (presentador y concursante), sus atajos (F11, Esc, F12 solo sin empaquetar), el IPC y los cambios de monitor.
- `electron/vista.js`: revisa lo que se manda al concursante y copia solo los campos conocidos.
- `electron/preload-*.js`: API mínima de cada ventana (`window.presentador` y `window.concursante`).
- `electron/protocolo.js`: sirve `compilado/` en `app://rosco/` y rechaza rutas de fuera de esa carpeta.
- `src/compartido/`: `vista.ts` (lo que puede ver el concursante), `sucesos.ts` (compara dos vistas y dice qué ha pasado) y `puente.ts` (tipos de la API de los preload).
- `src/motor/`: `tipos.ts` (estado y acciones), `partida.ts` (reglas, función pura `reducir`), `motor.ts` (guarda el estado y avisa a los suscriptores).
- `src/datos/`: `letras.ts`, `pregunta.ts` (tipo del esquema JSON), `validacion.ts` (reglas de una pregunta válida), `correccion.ts` (corrige lo que se escribe), `banco.ts` (carga y sorteo) y `preguntas/*.json`.
- `src/index.html` y `src/concursante.html`: las dos páginas. La del concursante no debe importar el banco ni la sesión.
- `src/interfaz/`: componentes Svelte, `sesion.ts` (ajustes de la partida; une el motor con las preguntas), `teclado.ts` (tecla → acción), `reloj.ts` (envía el `tick` mientras se juega), `sonidos.ts` (Web Audio), `preferencias.ts` (silencio), `celebracion.ts` (cuánto confeti), `estilos/` y `fuentes/` (Fredoka para títulos y letras, Barlow para texto; licencia OFL).
- `compilado/` (Vite) y `dist/` (electron-builder): generadas, fuera de Git.

El rosco escala con la variable CSS `--size`. Colores de las letras: azul (pendiente), verde (acierto), rojo (fallo) y borde dorado (letra actual).

### CSP

No admite estilos en línea ni recursos `data:` salvo imágenes. En Svelte, usar `style:propiedad={valor}` y no `style="..."`.

## Arquitectura

- **Motor separado de la interfaz.** Lógica pura, sin DOM ni Electron. La interfaz envía acciones y se suscribe a los cambios de estado.
- **Máquina de estados:** configuración → listo → jugando ⇄ pausa → fin.
- **Acciones:** configurar, empezar, acierto, fallo, pasar, deshacer, pausar, reanudar, tick, volver. Las que no tocan en la fase actual se ignoran.
- **Estado inmutable y convertible a JSON**, para poder enviarlo a otras ventanas o al móvil. Solo contiene letras: la respuesta no debe llegar nunca a la pantalla del público.
- **Historial de acciones:** permite deshacer y servirá para repeticiones y estadísticas.
- **Temporizador con marcas de tiempo reales**, nunca contando ticks de `setInterval`. Cada acción descuenta antes el tiempo pasado, así que una jugada que llega tarde no cuenta.
- **Tests unitarios** del motor.
- **Seguridad de Electron:** mantener `contextIsolation`, `sandbox`, `nodeIntegration` desactivado y la CSP. Comunicación con el proceso principal solo por preload + IPC, con una API mínima y validada.

### Esquema de las preguntas (JSON)

```
{ id, letra, tipo: "empieza" | "contiene", definicion, respuesta, alternativas: [], dificultad: 1-3, tematica }
```

### Dos ventanas

- La partida vive en la ventana del presentador. El proceso principal solo reenvía la `VistaPublica` a la del concursante.
- La definición y la respuesta no salen de la ventana del presentador hasta la fase `fin`. Al añadir un campo a la vista hay que añadirlo en `src/compartido/vista.ts` y en `electron/vista.js`.
- El presentador ve siempre la respuesta solo si la del concursante está en otro monitor. En el mismo monitor sigue haciendo falta la R.

### Sonidos y animaciones

- Salen de `detectarSucesos(antes, ahora)`, sin tocar el motor. Deshacer, pausar y continuar no producen sucesos.
- Los sonidos se crean por código, sin archivos. Solo suena la ventana del presentador; las animaciones y el confeti van en las dos.
- Silenciar: botón de altavoz siempre y tecla M solo en el modo familiar, porque en el individual hace falta para escribir.
- Con `prefers-reduced-motion` no hay confeti ni animaciones de jugada; los sonidos siguen.

## Modos de juego

La pantalla de inicio deja elegir entre dos:

- **Familiar:** hay presentador y el concursante responde en voz alta. **El concursante no debe ver la definición**: la gracia es que el presentador la lea. Su pantalla solo enseña el rosco, la letra, el tipo de pista, el tiempo y los aciertos.
- **Individual:** juega una persona sola, sin presentador. Lee la definición en pantalla, escribe la respuesta y el juego la corrige.
  - No cuentan tildes, mayúsculas, signos ni un artículo delante, y valen las `alternativas`. La ñ sí cuenta. Una falta es un fallo.
  - Un intento por letra. Intro responde; con la caja vacía, pasa palabra.
  - Sin deshacer ni ver la respuesta. Las letras no son atajos.
  - Usa `ControlesIndividual.svelte`, `Sesion.responder` y `src/datos/correccion.ts`.

Para que solo el presentador vea las preguntas hay dos vías: una segunda pantalla (Fase 2) o el móvil o tablet del presentador en la red de casa (Fase 7). Con una sola pantalla (Fase 1) no se puede evitar que se vea la definición, solo la respuesta.

## Modo familiar

- **Presentador:** ve la definición y la respuesta, lee en voz alta y controla el rosco.
- **Concursante:** responde en voz alta. No escribe nada.

| Acción | Teclas |
| --- | --- |
| Acierto (verde) | A, flecha derecha |
| Fallo (rojo) | F, flecha izquierda |
| Pasar palabra (amarillo) | Barra espaciadora |
| Deshacer | Ctrl+Z |
| Pausa / reanudar | P |
| Ver la respuesta | Mantener R |
| Silenciar | M |

### Reglas con un solo concursante

- Tiempo configurable, 150 s por defecto. Empieza al pulsar "Empezar".
- Acierto y fallo marcan la letra y avanzan a la siguiente pendiente. Pasar la deja pendiente para la siguiente vuelta.
- El rosco solo da vueltas por las letras pendientes.
- Acaba cuando no quedan pendientes o se agota el tiempo.
- Deshacer recupera la letra y el turno, pero no el tiempo gastado.
- Si la última jugada cerró el rosco, se puede deshacer desde el final y la partida vuelve en pausa. Si se agotó el tiempo, no.
- Pasar palabra **no** detiene el tiempo con un solo concursante. Es configurable, porque con 2 jugadores sí lo detendrá. Al detenerlo, la partida queda en pausa hasta pulsar "Continuar".

### Interfaz

- **Respuesta privada:** con una sola pantalla está oculta y solo se ve mientras se mantiene pulsado un botón o la tecla R.
- **Letra actual:** pulso suave de escala y brillo dorado que late. Visible desde el sofá, sin molestar.
- **Cambio de letra:** transición fluida. Respetar `prefers-reduced-motion`.
- **Últimos 10 s:** el marcador cambia de color y late.
- **Al llegar a 0:** se bloquean los controles y aparece la pantalla final.
- **Pantalla de inicio:** nombre, tiempo, temática y dificultad. Al principio filtran el banco local; después servirán para la IA.
- **Pantalla final:** aciertos, fallos, letras sin contestar, lista de respuestas falladas o pendientes, "Jugar otra vez" y "Volver al inicio".

## Hoja de ruta

- **Fase 0 – Base:** CLAUDE.md, herramientas, motor con máquina de estados y tests, reorganización de carpetas.
- **Fase 1 – Modo familiar en una pantalla:** todo lo anterior, más un banco local de preguntas originales (al menos 2 por letra, temática "general") y rosco aleatorio en cada partida.
- **Fase 2 – Dos ventanas y dos modos:** pantalla del público (completa, detecta el segundo monitor) y panel del presentador, sincronizados con el motor. La definición y la respuesta solo llegan al panel del presentador. Se añade el modo individual y el selector de modo.
- **Fase 3 – Sonidos y animaciones:** acierto, fallo, pasar, cuenta atrás y rosco completado con confeti. Silenciar con M. Sonidos propios o de licencia libre, en local.
- **Fase 4 – Gestión de preguntas:** editor, paquetes por temática, importar/exportar JSON y evitar repetir preguntas recientes.
- **Fase 5 – Preguntas con IA:** rosco completo con la API de Claude según temática, dificultad y edad.
  - Llamada solo desde el proceso principal. Clave guardada con `safeStorage`, nunca en el renderer, los logs ni el repo.
  - Validar el JSON: la respuesta empieza por o contiene la letra, la definición no incluye la respuesta y no hay duplicados. Regenerar solo las letras inválidas.
  - Guardar los roscos generados y recurrir al banco local si no hay conexión.
- **Fase 6 – Competición:** 2 jugadores o equipos con un rosco cada uno. Pasar o fallar cede el turno y detiene tu reloj. Marcadores y récords en un archivo local.
- **Fase 7 – Extras:** móvil o tablet como panel del presentador, con las preguntas y los controles (servidor local + QR + WebSocket), lectura con voz, modo infantil, estadísticas y temas visuales.
