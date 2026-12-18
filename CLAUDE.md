# Sabelotodo

Antes se llamaba «El Rosco»; el nombre nuevo lo eligió David. «El rosco» queda como nombre de uno de los juegos.

**El nombre interno sigue siendo `el-rosco`** (`name` de `package.json`, `appId`, formato de los archivos exportados y repositorio). De él depende la carpeta `userData`: si cambia, se pierden preguntas, puntuaciones, jugadores y clave. Un test lo comprueba. No añadir `productName` fuera de `build`.

Juego de escritorio inspirado en la prueba final del "rosco" de los concursos de TV: 25 letras en círculo y una definición por letra que hay que acertar antes de que se acabe el tiempo. Proyecto personal.

Repo: https://github.com/davidgo2003-cyber/el-rosco (rama `main`).

> Este archivo se actualiza al final de cada fase.

## Visión

Hoy es un juego familiar; debe crecer hasta ser un juego grande, con muchas opciones y una interfaz moderna, fluida e inteligente. Cada decisión técnica se piensa para escalar: más modos, más jugadores, varias pantallas, móvil como mando y preguntas generadas por IA.

## Reglas fijas

- Diseño propio. Nada de logotipos, nombres ni marcas del programa de TV.
- En las pistas de fútbol pueden salir nombres de clubes y competiciones, solo como texto (aprobado por David). Sin escudos, fotos ni colores de equipos.
- Todo lo nuevo es de diseño propio: minijuegos con nombre y reglas propias, sin personajes, canciones, logotipos ni marcas conocidas.
- Verde, rojo y borde dorado significan acierto, fallo y letra actual en todos los decorados.
- 25 letras, sin K ni W. Cada pregunta es "empieza por" o "contiene" (lo normal en Ñ, Q, X e Y).
- Todo en español: interfaz, comentarios, commits y comunicación.
- Funciona sin internet, salvo las funciones de IA. No se carga nada externo.
- Electron 45.4.1 y electron-builder 26.18.0, con versiones exactas.
- No ejecutar `npm audit fix --force`: los avisos vienen de herramientas de desarrollo.
- Preguntar antes de añadir cualquier dependencia (por ejemplo, `node-llama-cpp`).

## Forma de trabajar

1. Proponer el plan por bloques y esperar la aprobación de David.
2. Implementar.
3. Probar solo lo nuevo o lo modificado (ver «Pruebas»).
4. Enseñar el resultado.
5. Hacer commit solo cuando David lo confirme.
6. Preguntar antes de cada push.

### Pruebas

Pedido por David el 17 de diciembre de 2026: pasar toda la batería en cada cambio hacía lento el proceso.

- **Mientras se desarrolla un bloque:** solo los tests de lo nuevo o lo modificado, con `npx vitest run <archivos>` (o `-t "<nombre>"`). Cada cosa nueva lleva sus propios tests.
- **No ejecutar `npm test` completo ni `npm run tipos` en cada bloque.**
- **Punto de control de un juego nuevo:** solo lo de ese juego: sus tests, `npm run tipos` y probarlo con `npm start`. **Nada de repasar todos los modos ni todos los decorados** (pedido por David).
- **Batería completa** (`npm test`, `npm run tipos`, `npm start` y revisión con David) solo al cerrar una etapa o antes de un instalador. Lo que falle ahí se arregla antes de seguir.
- Avisar a David al llegar a un punto de control, para que decida si se hace en ese momento.
- **Ser decidido** (pedido por David): tomar las decisiones de detalle y contarlas, en vez de preguntar. Preguntar solo lo que cambia su idea de un juego; commits, pushes y dependencias siguen necesitando su permiso.

## Estado actual

**Orden nuevo desde el 17 de diciembre de 2026 (ver «Camino de la V1.0»): primero la Etapa A (terminar los juegos y lo pendiente) y al final la Etapa B (el gran rediseño de la interfaz y la Noche de concurso).** La Subasta (ver su apartado): hecha y probada con la app (sus tests, tipos y una partida simulada con las dos pantallas). Falta que David la pruebe. **Plan del 17 de diciembre de 2026:** Mímica Contrarreloj, Desactiva la Bomba, Enigma y Cinco alturas (hechos, solo con sus tests); después, la interfaz de la Noche de concurso (no negociable para David) y, si da tiempo, La Intro Imposible por capas (canciones de dominio público tocadas por código) y por segundos (música del usuario); cuando estén los tres, las pruebas completas y después la interfaz. La Intro Imposible, después de Nochebuena. Pendiente de prueba real: Mecha corta y Pulsadores con varios móviles, el segundo monitor y la IA con una clave real.

**En marcha: «Mecha corta», el juego de la bomba (ver su apartado). Bloques 1 (reglas), 2 (conexión de los móviles) y 3 (partida y sonidos) hechos; falta el 4: una partida con varios móviles reales, que hasta ahora solo se ha simulado. David la hará el fin de semana del 19 de diciembre de 2026.**

**Camino de la V1.0: hechos los equipos y perfiles, con las transiciones entre pantallas, y el juego del árbol (ver sus apartados). También el nombre nuevo, Sabelotodo. También Pulsadores (falta probarlo con móviles reales). La Noche de concurso pasa a la Etapa B, al final.**

**Camino de la V1.0 (Fases 10 a 14). Siguiente: Fase 10, Navidad y suelo, que David quiere estrenar en Nochebuena de 2026. Plan aprobado, en cinco bloques.** Hechos: bloques 1 (suelo), 2 (decorado de Navidad), 3 (preguntas de Navidad), 4 (doce campanadas) y 5 (submenús). El repaso está hecho. Falta el instalador 0.10.0, que no se genera hasta que David lo pida. La Fase 9 está terminada: estadísticas, fútbol con IA y temas visuales. Versión publicada: 0.9.0. La Fase 8 (modo fútbol) está terminada: familiar, individual y 1 contra 1. De la IA falta confirmar con una clave real la calidad de las preguntas, el tiempo y el coste: hasta ahora solo consta la prueba con un servidor simulado. Hay sonidos, animaciones y confeti. Hay pantalla del concursante sin preguntas y modo individual. La detección y la pantalla completa en un segundo monitor real están sin probar: solo se han simulado.

El modo familiar está completo: inicio, partida y final con repaso. El banco local tiene 250 preguntas de temática "general" (10 por letra) y 100 de "navidad" (4 por letra: 2 fáciles y 2 más difíciles). Ninguna respuesta se repite entre las dos. Cada rosco es aleatorio y no repite preguntas hasta que han salido todas las de esa letra; después usa las más antiguas. Se recuerda al cerrar la app (`localStorage`).

Niveles: fácil (dificultad 1), mezclado (todas) y difícil (2 y 3). Los tests exigen al menos 2 preguntas por letra en cada temática y nivel. Los ajustes de la partida se pierden al cerrar la app; el silencio, la cámara, el tema visual y la animación de entrada se recuerdan (`localStorage`).

### Comandos

- `npm ci`: instala las dependencias exactas (la primera vez o tras cambiar `package-lock.json`).
- `npm start`: compila y abre la app.
- `npx vitest run <ruta>` o `npx vitest run -t "<nombre>"`: tests de lo que se ha tocado (uso normal).
- `npm test`: todos los tests (Vitest). Solo en los puntos de control.
- `npm run tipos`: comprobación de tipos (svelte-check). Solo en los puntos de control.
- `npm run dist`: genera el instalador NSIS y la versión portable para Windows en `dist/`. Puede tardar más de 10 minutos.

### Herramientas

Vite + TypeScript + Svelte 5, todas como `devDependencies` con versión exacta. La única dependencia de la app es `@anthropic-ai/sdk` 1.21.0 (aprobada por David), que solo usa el proceso principal. TypeScript se queda en la 6: `svelte-check` 4.8.1 no admite la 7.0.

### Estructura

- `electron/main.js`: arranque de la app.
- `electron/ventanas.js`: las dos ventanas (presentador y concursante), sus atajos (F11, Esc, F12 solo sin empaquetar), el IPC y los cambios de monitor.
- `electron/almacen.js`: lee y guarda cualquier archivo de datos del usuario, con copia y reintentos. `electron/preguntas.js`, `electron/futbolistas.js` y `electron/puntuaciones.js`: revisan lo que entra y sale de cada uno. `electron/dialogos.js`: importar y exportar.
- `electron/ia.js`: clave cifrada y petición a la API de Claude.
- `electron/vista.js`: revisa lo que se manda al concursante y copia solo los campos conocidos.
- `electron/moviles.js`: servidor de la red de casa para los móviles de los jugadores.
- `electron/minijuegos.js`: lo mismo que `vista.js`, para la vista de cada minijuego.
- `electron/preload-*.js`: API mínima de cada ventana (`window.presentador` y `window.concursante`).
- `electron/protocolo.js`: sirve `compilado/` en `app://rosco/` y rechaza rutas de fuera de esa carpeta.
- `src/compartido/`: `vista.ts` (lo que puede ver el concursante), `minijuegos.ts` (lo que puede ver en los minijuegos), `sucesos.ts` (compara dos vistas y dice qué ha pasado) y `puente.ts` (tipos de la API de los preload).
- `src/motor/`: `tipos.ts` (estado y acciones), `partida.ts` (reglas, función pura `reducir`), `campanadas.ts` (reglas de las doce campanadas), `mecha.ts` (reglas de «Mecha corta»), `arbol.ts` (reglas de «El árbol»), `pulsadores.ts` (reglas de Pulsadores), `motor.ts` (`crearMotorDe`: guarda el estado de cualquier juego y avisa a los suscriptores).
- `src/datos/`: `letras.ts`, `pregunta.ts` (tipo del esquema JSON), `validacion.ts` (reglas de una pregunta válida), `correccion.ts` (corrige lo que se escribe), `banco.ts` (carga y sorteo), `coleccion.ts` (preguntas propias, corregidas y ocultas; importación), `puntuaciones.ts` (récords y clasificación), `estadisticas.ts` (estadísticas de un jugador), `formaciones.ts` (puestos, formaciones y sitio en el campo; sin respuestas), `futbol.ts` (futbolistas y sorteo del once), `futbolistas.json`, `plantilla.ts` (futbolistas propios por tema), `generacion.ts` y `generacionFutbol.ts` (revisan lo que escribe la IA y repiten lo que falla) y `preguntas/*.json`.
- `src/index.html`, `src/concursante.html` y `src/movil.html`: las tres páginas. Ni la del concursante ni la del móvil deben importar el banco ni la sesión.
- `src/interfaz/`: componentes Svelte, `sesion.ts` (ajustes de la partida; une el motor con las preguntas), `teclado.ts` (tecla → acción), `reloj.ts` (envía el `tick` mientras se juega), `sonidos.ts` (Web Audio), `preferencias.ts` (silencio), `celebracion.ts` (cuánto confeti), `ambiente.ts` (luz), `archivo.ts` (datos guardados en un archivo: carga, cola y avisos), `marcador.ts` (apunta las partidas), `Puntuaciones.svelte`, `Estadisticas.svelte` y `MapaAciertos.svelte`, `Campo.svelte` y `perspectiva.ts` (campo de fútbol), `biblioteca.ts` (preguntas del juego más los cambios del usuario), `Preguntas.svelte` y `FormularioPregunta.svelte` (editor), `CrearConIA.svelte`, `RevisarFutbolistas.svelte`, `vestuario.ts` (futbolistas propios guardados), `menus.ts` (opciones de los menús y giro), `Menu.svelte`, `Entrada.svelte`, `Ajustes.svelte`, `estilos/` (`decorados.css` lleva todos los colores) y `fuentes/` (Fredoka para títulos y letras, Barlow para texto; licencia OFL).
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
- El presentador ve siempre la respuesta de la letra en juego, también con una sola pantalla. Pedido por David: la necesita para saber si el concursante acierta.

### Preguntas propias

- Se guardan en `preguntas.json`, en la carpeta de datos de la app (`userData`), con una copia de la versión anterior. Si el archivo se daña, se aparta y se recupera la copia.
- Las del juego nunca se modifican: se guarda la corrección o que está oculta, por su `id`. Por eso **no hay que cambiar los `id` de `preguntas/*.json`**.
- El sorteo busca cada letra en la temática y nivel elegidos, después en la temática con cualquier nivel y después en General. Una temática puede tener pocas letras.
- Windows bloquea a ratos los archivos recién escritos (`EPERM`): cualquier escritura debe reintentarse, como en `conReintentos`.
- El proceso principal comprueba tipos y tamaños; `validacion.ts`, las reglas del juego.
- Para probar sin tocar los datos reales, arrancar con otra carpeta (`app.setPath("userData", ...)`).

### Preguntas de Navidad

- Van en `preguntas/navidad.json`. Como se leen delante de niños, ninguna pista desvela quién trae los regalos.
- Papá Noel y los Reyes Magos salen como tradición; nada de personajes ni marcas con dueño.

### 1 contra 1

- En el código, "duelo". `EstadoPartida.duelo` es `null` con un solo concursante. Si no, lleva `turno` (0 o 1) y `rival`, lo del jugador que espera.
- **El rosco, la letra y el tiempo del estado y de la vista son siempre los de quien tiene el turno.** Así, lo que ya funcionaba con un jugador funciona con dos. Para verlos en su orden: `ladosDe` (motor) y `duelo.jugadores` o `verDesde` (vista).
- Un jugador ha acabado cuando su `actual` es `null`: rosco completado o tiempo agotado. El otro sigue solo, y fallar o pasar ya no le para el reloj.
- Al ceder el turno, la partida queda en pausa con motivo `turno`. Deshacer devuelve el turno en pausa, salvo a quien ya no tiene tiempo.
- `TableroDuelo.svelte` (en las dos ventanas) deja ver un momento la última jugada y después pasa al otro. `Placa.svelte`: marcador de cada jugador. `FinalDuelo.svelte`: ganador y repaso de los dos.
- El segundo rosco se sortea sin las preguntas del primero. En la revancha empieza el otro jugador.
- En Puntuaciones se guarda una partida por jugador, con modo `duelo`, el rival y el resultado. No se avisa de récord en el centro: ahí va el ganador.

### Fútbol

- `Ajustes.juego` dice si es rosco o fútbol. El motor es el mismo: `CasillaRosco.letra` es una `Casilla`, una letra o las siglas de una posición (`LD`, `MCC`...), y no se repite dentro de un once.
- La sesión reparte `Ficha`: lo común a una pregunta del rosco y a un futbolista. `VistaPublica.formacion` es `null` en el rosco; con ella se elige entre `Campo.svelte` y `Rosco.svelte`.
- `Concursante.svelte` y `Campo.svelte` no deben importar `futbol.ts`: lleva las respuestas.
- Las pistas cuentan hechos que no cambian, nunca dónde juega alguien ahora ni récords que se puedan batir. Cada dato nuevo se contrasta antes con una fuente. Nada de «Marco» y «marcó»: la comprobación de que la pista no dice el nombre no mira las tildes.
- En el 1 contra 1, `sortearOnce` recibe los futbolistas que no salen en el primer once. Un test exige que nunca se repita ninguno entre los dos: al quitar futbolistas, tienen que quedar suficientes por puesto.
- `TableroDuelo.svelte` elige entre `Campo` y `Rosco`, y `Placa.svelte` dibuja el once en miniatura.
- Solo fútbol masculino (decidido por David en la Fase 9): 124 futbolistas.
- Laterales y extremos van por banda: un aficionado nota si un zurdo sale por la derecha.
- No cambiar los `id` de `futbolistas.json`. Los que ya han salido se recuerdan junto con las preguntas.
- En Puntuaciones llevan `juego: "futbol"` y la formación en `tematica`. Las del rosco no llevan `juego`, así valen las antiguas. La formación no separa categorías.
- El campo es un SVG con la perspectiva ya calculada. La cámara es `scale` con `transform-origin` en la posición en juego, así que nunca se sale del dibujo.

### Puntuaciones

- Se guardan en `puntuaciones.json` (`userData`), las 5000 últimas. Solo partidas terminadas y con nombre.
- Solo compiten partidas del mismo juego, modo, nivel y tiempo (`Categoria`), sea cual sea la temática. Decidido con David.
- El jugador se reconoce por su nombre sin tildes ni mayúsculas (`claveDe`).
- `marcador.ts` escucha al motor. Si se deshace el final, borra la partida y la vuelve a apuntar al terminar, con el mismo `id`.
- La primera partida de un jugador en una categoría no es récord, es su primera marca. El récord viaja en la `VistaPublica` (`record`) para que lo vea también el concursante.

### Jugadores y equipos

- `src/datos/grupo.ts` (reglas), `electron/grupo.js` (revisión), `plantel.ts` (archivo `jugadores.json` en `userData`) y `Jugadores.svelte` (pantalla). Se entra desde Ajustes y desde el formulario de la partida, no desde el menú principal.
- Cada uno tiene nombre, color y avatar (`Cara`). Un equipo es igual, con sus `miembros`.
- **Se reconocen por el nombre**, como las puntuaciones (`caraDe`): así el avatar sale en la partida, en Puntuaciones y en Mecha corta sin guardar nada más. Por eso no puede haber dos nombres iguales, tampoco entre jugador y equipo. Al cambiar un nombre, las puntuaciones de antes se quedan con el anterior.
- Al preparar la partida se eligen con un clic, y se puede seguir escribiendo un nombre cualquiera. En el modo individual no salen los equipos.
- `cara` viaja en la vista hasta el concursante y los móviles: `null` si no está guardado.
- Para añadir un color o un avatar: en `grupo.ts` y en `electron/grupo.js` (un test lo comprueba), y su dibujo en `Avatar.svelte` o su color en `decorados.css`. Ningún color puede confundirse con el verde, el rojo o el dorado de las jugadas.
- **Transiciones:** `conTransicion` (View Transitions) al cambiar de pantalla. Solo se mueve el panel (`.inicio`, `.editor`, `.estadisticas`); el fondo y el menú siguen vivos. Una pantalla nueva con otra clase hay que añadirla en `grupo.css`.

### Estadísticas

- `estadisticas.ts` las calcula con las partidas guardadas, sin nada aparte. `Estadisticas.svelte` es la pantalla y `MapaAciertos.svelte` el rosco o el campo con porcentajes.
- Cada `Puntuacion` lleva `casillas` (`bien` y `mal`). Las anteriores a la Fase 9 no lo tienen, y cuentan para todo menos para el mapa. Lo que se queda sin contestar no cuenta.
- En el fútbol se agrupa por puesto, no por posición, para poder sumar formaciones distintas.
- La racha es de días seguidos jugando. Una letra necesita 3 respuestas para salir como floja.
- El color nunca va solo: el porcentaje está siempre escrito.

### Preguntas con IA

- La clave se guarda cifrada con `safeStorage` en `clave-ia.bin` (`userData`). La interfaz puede guardarla y borrarla, pero no leerla. No escribirla nunca en un log.
- Modelo `claude-opus-5-5`, esfuerzo medio, respuesta con esquema JSON y `fallbacks: "default"` (si rechaza una petición, la atiende otro modelo). Si cambia el modelo, cambiar también los precios de `costeDe`.
- Solo se envían la temática, la edad, la dificultad y las respuestas que ya hay de esa temática. Nunca nombres de jugadores.
- Hasta 3 intentos, y cada uno pide solo las letras que faltan. Las que no salgan se completan con General.
- Las preguntas se guardan como propias, con `id` que empieza por `ia-`.
- **Fútbol:** pide 13 futbolistas (`PLANTILLA`), los que hacen falta para cualquier formación. **No se guardan hasta que alguien los revisa**, porque el juego no puede saber si un dato es cierto. Van en `futbolistas.json` (`userData`), cada uno con su `tema`.
- `Ajustes.tema` es el tema elegido, o `""` para los del juego. Los puestos que falten se completan con los del juego, y `esElMismo` evita que alguien salga dos veces con otro `id`.
- En `electron/ia.js`, cada juego es un `ENCARGO` con sus instrucciones, su esquema y su revisión. La lista de puestos está también en `electron/futbolistas.js`, y un test comprueba que coincide.
- Los errores viajan como códigos (`ErrorIA`) y los textos están en `CrearConIA.svelte`. Las clases de error con código propio no están en el `require` del SDK: usar `error.errorCode`.
- Para probar sin gastar: `ANTHROPIC_BASE_URL` apuntando a un servidor local. Instalada, la app ignora esa variable.

### Minijuegos

- Cada uno lleva su motor (`reducirX` con `crearMotorDe`) y su componente, que publica una `VistaMinijuego`. Mientras hay una, sustituye a la del rosco en las dos ventanas. `conectarReloj` sirve para todos.
- Para añadir uno: su vista en `minijuegos.ts` (con su nombre en `minijuego`), su revisión en `electron/minijuegos.js` y su sitio en `Concursante.svelte`, que no debe importar preguntas.
- Las preguntas salen de `Sesion.sortearRapidas`: una por letra, primero las que no han salido y las cortas. Comparte la memoria con el rosco.

### Doce campanadas

- `Campanadas.svelte` (presentador), `Esfera.svelte` y `FinalUvas.svelte` (las dos ventanas), `uvas.ts` (sonidos). De 5 a 20 s por pregunta, 10 por defecto.
- Al resolver una pregunta suena su campanada y se ve ya la siguiente, pero su tiempo no corre hasta 2,5 s después (4 s en la primera, con los cuartos). Mientras tanto no se puede marcar.
- Ctrl+Z corrige solo la última uva y no toca el tiempo.
- La uva pendiente es del color de las letras, no verde: el verde es acierto. No se guarda en Puntuaciones.
- La opción «Doce campanadas» (C) sale en Jugar en temporada o con el decorado puesto (`opcionesDe`).

### El árbol

- Juego por equipos (de 2 a 4) con presentador. Reglas aprobadas por David.
- **Reglas** (`motor/arbol.ts`): en su turno, cada equipo elige tres opciones (1 adorno), pregunta (2; en el código, `definicion`) o letra a letra (3, y 1 menos por cada pista, dos como máximo). Un solo intento. Fallar no resta, pero el equipo siguiente puede robar una vez: 10 s y 1 adorno.
- **La estrella:** con 10 adornos (o 6 u 8, se elige) se puede gastar el turno en una pregunta difícil. Si acierta, gana; si falla, pierde 3. No se roba.
- El orden se sortea en cada partida. A las 12 rondas gana quien más adornos tenga, o hay empate.
- `datos/retos.ts` sortea la pregunta según el reto y saca las opciones falsas de otras preguntas del banco. `Sesion.sacarTarjeta` la apunta como vista.
- Ctrl+Z corrige solo la última jugada y vuelve a la pregunta en pausa.
- **`compartido/arbol.ts` no debe importar el banco**: lo usa la pantalla grande. La definición y la respuesta no salen hacia ella hasta que se resuelve la pregunta.
- `Arbol.svelte` (presentador), `MesaArbol.svelte` (las dos ventanas), `ArbolEquipo.svelte` (cada árbol), `arboles.ts` (sonidos), `arbol.css`, y `Guardados.svelte` (fila de jugadores guardados, también en `Inicio.svelte`).
- **Son preguntas sin más:** ni «empieza por» ni «contiene», que son solo del rosco (pedido por David). La pantalla grande no enseña la pregunta: la lee el presentador.
- **Animación:** los árboles crecen al empezar y se mecen; los adornos caen, oscilan y, si se pierden, botan en el suelo; el árbol bota al acertar y se sacude la nieve al fallar (`reaccionDe`). Las luces se encienden según lo que falta para la estrella. Los adornos van dentro de `.arbol__copa`, para moverse con las ramas.
- Las bolas llevan el color del equipo. El abeto (`--abeto`) va apagado para que no parezca el verde de acierto.
- Sale en Jugar (A) en temporada o con el decorado de Navidad, como las campanadas. No se guarda en Puntuaciones.

### Mecha corta

- Nombre propio del juego de la bomba. Plan aprobado por David. De 2 a 12 jugadores, cada uno contesta desde su móvil.
- **Reglas** (`mecha.ts`): se puede contestar varias veces hasta que se acaba la mecha. Acertar pasa la bomba; si explota, se pierde una vida. La mecha se acorta un 8 % por vuelta, hasta la mitad. `acierto` lleva el jugador y el número de pregunta, para que no cuente lo que llega tarde. `perdonar` devuelve la última vida.
- **Servidor** (`electron/moviles.js`): HTTP y avisos por `EventSource`, sin dependencias. Solo existe con la sala abierta, en el puerto 8765 (o hasta el 8769 si está ocupado). Se entra con un código de 4 cifras, que cambia en cada sala.
- **Solo sirve los archivos de `movil.html`**, que saca de `compilado/manifest.json`. Los demás llevan las preguntas. Un test lo comprueba.
- **Una respuesta correcta no sale nunca hacia un móvil.** Se corrige en la ventana del presentador.
- Cada móvil se reconoce por una galleta `HttpOnly`. Si se corta, vuelve solo a su sitio, o entrando otra vez con el mismo nombre. Da señales cada 4 s.
- Solo acepta peticiones a una dirección numérica y con `Origin` propio, para que otra web no pueda usarlo.
- **Partida:** `crearPartidaMecha` (`src/compartido/mecha.ts`) da lo que ve todo el mundo. La definición va aparte (`EnvioMecha`), y `electron/moviles.js` la manda solo a quien tiene la bomba. La respuesta sale al acabar cada pregunta. Al añadir un campo, también en `electron/minijuegos.js`.
- No hay presentador: corrige el ordenador, y las dos ventanas ven lo mismo. Si corrige mal, «Era buena: devolver la vida» (Ctrl+Z).
- Con la partida en marcha no entra nadie nuevo. Si alguien sale o se le quita, queda fuera. El orden se sortea en cada partida.
- En la sala, «−» y «+» cambian cuántos caben (8 de salida), sin echar a nadie. Lo lleva el servidor (`plazas`). Con más de 8, las fichas del corro son más estrechas.
- Las preguntas se piden por tandas, porque no se sabe cuántas harán falta, y se apuntan como vistas al salir cada una.
- `MesaMecha.svelte` (jugadores en corro), `Bomba.svelte`, `Vidas.svelte`, `PartidaMovil.svelte` (lo que se ve en el móvil) y `mechas.ts` (sonidos).
- No se guarda en Puntuaciones.
- `SalaMoviles.svelte` (las dos ventanas), `MechaCorta.svelte` (presentador), `Movil.svelte` (móvil) y `qr.ts` (QR propio, siempre de versión 3).
- En los tests y simulaciones, escuchar en `127.0.0.1`: en `0.0.0.0` Windows abre el aviso del cortafuegos.

### Pulsadores

- De 2 a 8 jugadores con presentador. Cada uno pulsa desde su móvil, o con el teclado (hasta 4: teclas 1, 4, 7 y 0). Reglas aprobadas por David.
- **Reglas** (`motor/pulsadores.ts`): el presentador lee y abre los pulsadores; contesta el primero que pulsa, en 8 s. Si falla, pierde 1 punto (se puede quitar en los ajustes), no vuelve a pulsar esa pregunta y los demás pueden intentarlo. Quien pulsa antes de abrirse espera 2 s.
- La pregunta vale su dificultad (1 a 3) y la última, el doble. Si en 15 s no pulsa nadie, se pierde. Son 10, 15 o 20.
- **Desempate:** solo siguen los empatados. Ahí fallar no resta, para que decida un acierto.
- Ctrl+Z corrige solo la última jugada y vuelve en pausa.
- **Móviles:** la misma sala que Mecha corta. `EnvioPulsadores` lleva `juego: "pulsadores"` y va igual a todos; la pregunta y la respuesta no salen hasta que se resuelve. Se pulsa con `POST /pulsar` y cuenta el orden de llegada, así que depende de la wifi.
- `Pulsadores.svelte` (presentador), `MesaPulsadores.svelte` (las dos ventanas), `PulsadorMovil.svelte` (móvil), `pulsos.ts` (sonidos: cada jugador tiene su nota) y `pulsadores.css`.
- Quien no tiene perfil recibe un avatar y un color libres (`repartirCaras`, también en el árbol). No se guarda en Puntuaciones.

### La Subasta

- Etapa A. Idea de David: se elige un tema (por ejemplo, «películas de Disney») y se puja en voz alta cuántas se es capaz de decir: 1, 2, 5, 10... Quien gana la puja las dice; si llega, gana lo pujado y, si no, lo pierde.
- **Reglas** (`motor/subasta.ts`): de 2 a 4 equipos o jugadores con presentador. Rondas (3 a 15) y segundos de la prueba (20 a 120) ajustables. Cada puja tiene que subir y no puede pasar de las respuestas que tiene el tema (`maximo`). Mientras se puja no corre el reloj. `adjudicar` empieza la prueba; cada `acierto` lleva la respuesta y las repetidas no cuentan. Al llegar a la cifra se para el reloj. Se puede quedar en negativo.
- Quien abre la puja va rotando (`abre`). Con empate, otra ronda solo entre los empatados. Ctrl+Z (`corregir`) deshace la última puja o respuesta y vuelve en pausa.
- **Lo que se puja se ve en las dos pantallas:** el presentador lo apunta y la pantalla grande enseña cada puja con su avatar. La lista de respuestas válidas solo la ve el presentador; la pantalla grande ve las que se van diciendo y, al acabar la ronda, las que faltaron.
- **Temas** (`datos/subastas.json`, revisados por `datos/subasta.ts`): cada uno con al menos 15 respuestas; la primera forma de cada una es la que se enseña y las demás son alternativas (apellidos, nombres en otra lengua). Sin respuestas repetidas dentro de un tema (un test lo comprueba). Temáticas: General y Navidad. `Sesion.sacarTema` sortea sin repetir en la partida y recuerda los vistos con la misma memoria que las preguntas. «Otro tema» (`cambiarTema`) solo antes de la primera puja.
- El presentador escribe lo que dicen (sin tildes, mayúsculas ni artículo) o lo toca en la lista. Lo que no está en la lista se puede «dar por buena».
- `Subasta.svelte` (presentador), `MesaSubasta.svelte` (las dos ventanas; los atriles son los de Pulsadores), `compartido/subasta.ts` (vista; **no importa los temas**), `mazos.ts` (sonidos: `puja` y `martillo`) y `subasta.css`. La vista se revisa en `electron/minijuegos.js`.
- Teclas: Intro empieza, continúa y pasa al siguiente tema; P pausa (fuera de los campos de texto); Ctrl+Z corrige.
- No se guarda en Puntuaciones.

### Mímica Contrarreloj

- Etapa A. De 2 a 4 equipos con presentador. Por turnos, alguien del equipo representa sin hablar y su equipo adivina tantas palabras como pueda. Turnos de cada equipo (1 a 5) y segundos (30 a 120) ajustables.
- **Reglas** (`motor/mimica.ts`): el reloj no corre hasta «¡Adelante!» (`arrancar`). Cada acierto vale 1; pasar no resta, pero se pierde la palabra. La que está en juego al acabarse el tiempo no cuenta ni vuelve a salir. Con empate, una vuelta más solo entre los empatados. Ctrl+Z (`corregir`) deshace el último acierto o pase y vuelve en pausa.
- El motor solo lleva números de palabra; las palabras van en el mazo del presentador.
- **La palabra en juego no sale nunca hacia la pantalla grande**, solo su categoría. Las acertadas se ven al momento; las pasadas y la que se quedó a medias, al acabar el turno. La revisa `electron/minijuegos.js`.
- **Palabras** (`datos/mimica.json`, revisadas por `datos/mimica.ts`): por categoría, temática y dificultad, sin repetidas. El `id` sale de la palabra (`mi-...`), así que no cambiar las que ya existen. Temáticas General y Navidad; nivel fácil, mezclado o difícil, como el rosco. `Sesion.barajarMimica` las ordena: primero las de la temática y el nivel que no han salido. Cada palabra se apunta como vista al enseñarse.
- `Mimica.svelte` (presentador, con la tarjeta de la palabra), `MesaMimica.svelte` (las dos ventanas; usa la placa y las palabras de La Subasta y los atriles de Pulsadores), `compartido/mimica.ts` (vista), `gestos.ts` (sonidos) y `mimica.css`.
- Teclas: Intro empieza, arranca el turno y pasa al siguiente equipo; A o flecha derecha, acertada; Espacio o flecha izquierda, pasar; P pausa; Ctrl+Z corrige.
- En Jugar, con la I. No se guarda en Puntuaciones.

### Desactiva la Bomba

- Etapa A. De 1 a 4 equipos con presentador (con uno solo, se juega a superar la marca). No es «Mecha corta».
- **Reglas** (`motor/desactiva.ts`): cada equipo, en su turno, se enfrenta a varias bombas seguidas (2 a 5). La primera tiene 3 cables y vale 1 punto; cada una tiene un cable más y vale uno más (`cablesDe`, `valorDe`). Cada acierto corta un cable; cada fallo quita 10 s (`CASTIGO_MS`). Si se cortan todos, se suma y sale la siguiente bomba; si se acaba el tiempo, explota y el turno pasa al siguiente equipo. Turnos de cada equipo (1 a 3) y segundos por bomba (30 a 120) ajustables. Con empate ganan todos los empatados. Ctrl+Z (`corregir`) deshace la última respuesta y vuelve en pausa.
- Las preguntas son las del banco (`Sesion.sortearRapidas`), más difíciles en cada bomba: fácil, mezclado y después difícil. Al arrancar cada bomba se cambian las que quedaban por otras de su nivel. Se apuntan como vistas al salir.
- **La pantalla grande no recibe preguntas**: solo la bomba, sus cables y el reloj (`compartido/desactiva.ts`, revisada en `electron/minijuegos.js`). El presentador lee la definición y ve la respuesta.
- `Desactiva.svelte` (presentador), `MesaDesactiva.svelte` (las dos ventanas), `BombaCables.svelte` (la bomba en SVG), `cables.ts` (sonidos: tictac en los últimos 10 s y explosión) y `desactiva.css`. Los cables usan colores de jugador; el siguiente que hay que cortar lleva el borde dorado.
- Teclas: Intro empieza, arranca la bomba y pasa a la siguiente; A o flecha derecha, acierto; F o flecha izquierda, fallo; P pausa; Ctrl+Z corrige.
- En Jugar, con la D. No se guarda en Puntuaciones.

### Enigma

- Etapa A. De 1 a 4 equipos con presentador. Por turnos, cada equipo descifra una palabra en clave. Enigmas por equipo (1 a 6) y segundos (30 a 120) ajustables.
- **Reglas** (`motor/enigma.ts`): sin pistas vale 3; cada pista resta 1, hasta dos (la definición y, después, la primera y la última letra de cada palabra). Se puede decir más de una respuesta hasta que se acaba el tiempo. Si no lo sacan (tiempo o «No lo sacan»), rebota: los demás tienen 15 s para robarlo por 1 punto. Con un solo equipo no hay rebote. Con empate ganan todos los empatados. Ctrl+Z (`corregir`) deshace la última jugada y vuelve en pausa.
- **Cifrados** (`datos/enigma.ts`, funciones puras): al revés, números (A = 1, con la Ñ en el 15), desordenada, abecedario corrido (César de 1 a 4, con la Ñ) y símbolos (se sabe la mitad de las letras). Fácil: los tres primeros; difícil: los tres últimos; mezclado: todos. La palabra sale de las respuestas del banco que se pueden cifrar (`sirveParaEnigma`: de 4 a 14 letras, una o dos palabras, solo letras).
- **La solución no sale hacia la pantalla grande hasta que se acaba el enigma**; el mensaje, solo con el reloj en marcha. `compartido/enigma.ts` no importa el banco. Lo revisa `electron/minijuegos.js`.
- `Enigma.svelte` (presentador, con la solución y la pista a la vista), `MesaEnigma.svelte` (las dos ventanas), `claves.ts` (sonidos) y `enigma.css`.
- Teclas: Intro empieza, arranca y pasa al siguiente; A o flecha derecha, descifrado; I, pista; F o flecha izquierda, no lo sacan (o nadie lo roba); P pausa; Ctrl+Z corrige. En el rebote, un botón por equipo.
- En Jugar, con la E. No se guarda en Puntuaciones.

### Cinco alturas

- Idea de David (antes en «Juegos nuevos pedidos»). De 1 a 4 equipos con presentador. Tablero de 5 categorías × 5 alturas: fácil 1, medio 2, difícil 3, muy difícil 4 y extremo 5 puntos. **Sin reloj de partida: cada equipo elige una carta por ronda** (las rondas se eligen, 5 por defecto, hasta que no queden cartas), para no tener que jugar las 25.
- **Reglas** (`motor/alturas.ts`): el equipo del turno elige carta y contesta en un tiempo (10 a 60 s, 30 por defecto). Si falla o se acaba el tiempo, los demás tienen 10 s para robarla por la mitad (`valorRobo`, hacia arriba). Si nadie, se pierde. Con empate ganan todos los empatados. Ctrl+Z corrige la última jugada y vuelve en pausa. Cada carta es un número de 0 a 24: categoría × 5 + altura.
- **Preguntas** (`datos/alturas.json`, revisadas por `datos/alturas.ts`): propias, por categoría y altura, con 3 por altura (9 categorías, una de Navidad). El `id` sale de la categoría, la altura y la respuesta: no cambiarlas. `Sesion.sortearAlturas` elige 5 categorías (primero las de la temática) y una carta por altura que no haya salido; cada carta se apunta como vista al elegirla.
- **La pantalla grande ve el tablero y la pregunta en juego** (aquí sí: es un tablero de concurso); la respuesta, solo con la carta resuelta. `compartido/alturas.ts` recibe el tablero y no importa las preguntas. Lo revisa `electron/minijuegos.js`.
- `Alturas.svelte` (presentador: elige la carta tocándola en el tablero y ve la respuesta), `MesaAlturas.svelte` (las dos ventanas), `escalones.ts` (sonidos) y `alturas.css`.
- Teclas: Intro empieza y pasa al siguiente; A o flecha derecha, acierto; F o flecha izquierda, fallo (o nadie roba); P pausa; Ctrl+Z corrige.
- En Jugar, con la L. No se guarda en Puntuaciones. Pendiente, si David lo pide: la apuesta final.

### Palabras vetadas

- Pedido por David el 18 de diciembre de 2026 («Explicar sin decir»). Es Mímica con otra tarjeta: el mismo motor (`motor/mimica.ts`, acción `vetada`), la misma pantalla (`Mimica.svelte` con `juego="vetadas"`, con sus ajustes aparte) y la misma mesa (`MesaMimica.svelte`).
- Alguien del equipo explica la palabra sin decir sus 3 a 5 palabras vetadas. Acertada +1, pasar no resta y «¡Vetada!» (V) resta 1 y se pierde la tarjeta. La cifra del equipo es aciertos menos vetadas.
- **La palabra y sus vetadas solo las ve el presentador.** La pantalla grande ve las acertadas y, al acabar el turno, las demás (`castigos` y `vetadas` en la vista).
- Tarjetas en `datos/vetadas.json` (por categoría, temática y dificultad; `id` sale de la palabra, `ve-...`). Ninguna vetada puede ser la palabra ni repetirse.
- En Jugar, con la V.

### Sin pasarse

- Pedido por David el 18 de diciembre de 2026 («Adivinar el precio»). De 2 a 4 equipos con presentador. Rondas (5 a 15) y segundos para pensar (15 a 60) ajustables.
- **No solo precios** (pedido por David): cada carta es una cifra exacta con su unidad (precios en €, huesos, metros, un año...). Nada que cambie con el tiempo ni récords que se puedan batir.
- **Reglas** (`motor/precio.ts`; ahí la cifra se llama `precio`): en cada ronda sale una carta; cada equipo dice una cifra en secreto y el presentador lo apunta. Al destapar (o al acabarse el tiempo), gana 1 punto el más cercano sin pasarse y 3 si lo clava; los empatados ganan los dos. Si todos se pasan, nadie. Con empate al final, rondas de desempate solo entre los empatados. Ctrl+Z corrige el último destape.
- **La pantalla grande no ve ninguna cifra hasta destapar**: solo quién ha contestado (`contesto`). Lo revisa `electron/minijuegos.js`.
- Cartas en `datos/precios.json`: `objeto` (lo que hay que adivinar), `pista`, `cifra` (entero) y `unidad` (vacía en los años). Los precios, aproximados en España. `id` `pr-...`. `leerApuesta` entiende «1.250», «1250 €», «1250,00» y «206 huesos». `conUnidad` las escribe como se leen en España.
- `Precio.svelte` (presentador, con una caja por equipo: Intro apunta y pasa a la siguiente), `MesaPrecio.svelte` (las dos ventanas; atriles de Pulsadores), `compartido/precio.ts`, `etiquetas.ts` (sonidos) y `precio.css`.
- En Jugar, con la Q. No se guarda en Puntuaciones.

### Noche de concurso (lógica)

- Pedido por David: primero la lógica entera y después la interfaz (Etapa B). La pantalla actual es sencilla, sin el diseño.
- **Reglas** (`motor/noche.ts`): de 2 a 4 equipos y de 2 a 9 pruebas en el orden elegido (se puede sortear), entre Pulsadores, La Subasta, Mímica, Desactiva la Bomba, Enigma, Cinco alturas, El árbol, Palabras vetadas y Sin pasarse. Cada prueba se juega con sus reglas y sus ajustes de siempre. Puntos de la noche por puesto: 5, 3, 2 y 1; los empatados comparten el puesto mejor. La última vale doble (opcional).
- Desempates de la noche: más primeros puestos y después quién quedó mejor en la última prueba en la que no empataron. Si siguen igual, comparten la victoria.
- **Eliminación** (opcional, con 3 o más equipos): al acabar la penúltima prueba se va el último, salvo empate en ese puesto. No juega la final.
- Fases: configuración → presentación → prueba → recuento → … → fin. «Repetir la prueba» (`corregir`) vuelve a la prueba recién apuntada, también desde el final.
- **Cada juego en modo noche** recibe `noche` (sus equipos y `terminar`): los equipos llegan puestos y no se puede cambiar cuántos; al acabar, «Ver el recuento de la noche» pasa sus marcas con `resultadoDeJuego`. Los ganadores del juego (por ejemplo, tras su desempate) van siempre delante.
- **Pulsadores en la noche:** con el teclado o con un móvil por equipo. Con móviles, la sala recibe los equipos (`fijarEquiposSala`, `fijarEquipos` en `electron/moviles.js`) y el móvil, al poner el código, pide los que quedan libres (`POST /puerta`) y elige uno en vez de escribir su nombre. El servidor guarda el nombre exacto del equipo, para que la noche lo reconozca; por eso los nombres de equipo de la noche tienen 16 letras como máximo. No se empieza hasta que cada equipo tiene su móvil.
- `Noche.svelte` (presentador) dibuja cada prueba con el mismo `juegoDeEquipos` de `Aplicacion.svelte`. La noche sigue viva al salir al menú, hasta cerrar la app.
- **Pantalla grande:** entre pruebas, `VistaNoche` (`compartido/noche.ts`, revisada en `electron/minijuegos.js`) y `MesaNoche.svelte`; durante la prueba, la vista del juego.
- En Jugar, con la N. No se guarda en Puntuaciones.

### Contenidos propios de cada juego

- Pedido por David: todos los juegos se pueden personalizar y crear con IA. Los que usan el banco (rosco, campanadas, árbol, Mecha corta, Pulsadores, Desactiva la Bomba y Enigma) ya lo tenían con Preguntas; bajo su temática, `AccesosContenido.svelte` lleva a Preguntas o a Crear con IA y se vuelve al juego (`delBanco` en `Aplicacion.svelte`).
- **Vestuario** (`Vestuario.svelte`, en Preguntas con la V): temas de futbolistas propios. Crear tema, añadir, corregir (también puesto y dificultad, en `RevisarFutbolistas.svelte`), importar y exportar. Un tema importado con un nombre que ya existe entra como «tema (2)» (`importarPlantilla`). Los del juego se corrigen u ocultan en `FutbolistasDelJuego.svelte`: se guardan como propios con su mismo `id` en los temas reservados `@corregidos` y `@ocultos` (`delJuegoCorregidos`), que no salen como temas ni se importan. Si se ocultan todos los de un puesto, el once se completa con todos.
- **Temas y palabras** (`TallerJuegos.svelte`, con la T): La Subasta, Mímica, Cinco alturas, Palabras vetadas («palabra: vetada, vetada, vetada») y Sin pasarse («qué | pista | cifra unidad»). Se guardan en `juegos.json` (`userData`) **con la misma forma que `subastas.json`, `mimica.json` y `alturas.json`**, así que los revisan las mismas funciones (`datos/propios.ts`) y `electron/juegos.js` comprueba tipos y tamaños. Se escribe una línea por respuesta, palabra o carta («pregunta | respuesta»; alternativas con « / »).
- **Corregir lo del juego:** se guarda una copia propia con el mismo `id` (La Subasta) o la misma categoría (Mímica y Cinco alturas), que sustituye a la del juego (`juntarSubasta`...). «Deshacer» la borra y vuelve la del juego.
- `Sesion.contenidos` junta lo del juego y lo propio; las temáticas de esos tres juegos salen de ahí.
- **IA:** `ENCARGOS` de `subasta`, `mimica` y `alturas` en `electron/ia.js` (`pedirJuego`). Solo se envían el nombre del tema, la edad y lo que ya existe. Lo que llega lo revisa `datos/generacionJuegos.ts` y se abre en el formulario para revisarlo antes de guardar. Los textos de error están en `erroresIA.ts`.
- Importar y exportar cualquier contenido: `importarContenido` y `exportarContenido` (`electron/dialogos.js`, `CONTENIDOS`).

### Entrada y menús

- `Aplicacion.svelte` guarda en `seccion` qué pantalla se ve: entrada → menú → submenús → preparar la partida (`Inicio.svelte`) o la pantalla que toque. `ANTERIOR` dice a dónde se vuelve.
- Menú principal: primer plano del rosco y lista. Elección de modo: el rosco entero. Es el mismo `Menu.svelte` con la cámara en otro sitio.
- **No sobrecargar el menú** (pedido por David): el principal se queda en Jugar, Preguntas, Puntuaciones y Ajustes, y un test lo comprueba. Los juegos nuevos van en "jugar" o en un submenú suyo. Los minijuegos tendrán el suyo cuando haya más de uno: un submenú con una sola opción sobra.
- Niveles (`Nivel` en `menus.ts`): `menu`, `jugar`, `modos` (rosco), `futbol` y `taller` (preguntas).
- Para añadir un juego: una opción en `menus.ts` con una letra libre. No poner opciones que todavía no hagan nada.
- Con un clic basta: si la opción no era la elegida, primero gira y después entra. También flechas, rueda, la letra de la opción e Intro. Puntuaciones usa la U, porque la P es de Preguntas.
- Esc vuelve atrás y solo lo atiende `Aplicacion.svelte`. En pantalla completa, el proceso principal lo usa para salir de ella y no llega a la página.
- La entrada se salta con cualquier tecla o clic y no sale con `prefers-reduced-motion`. Los sonidos de los menús son los `Efecto` de `sonidos.ts`. Abrir el audio para la página cerca de un segundo: se hace con el telón en negro (`preparar`).

### Cámaras y luz

- Cámaras: `fija` (clásica), `inclina` y `cerca` (primer plano, la de por defecto). Se recuerda en `localStorage`.
- La cámara y la temática viajan en la `VistaPublica` (`Ambiente`), así que llegan también al concursante.
- El primer plano solo se usa mientras se juega. Antes de empezar, al final y en la pantalla del concursante se ve el rosco entero, con `inclina`.
- `Rosco.svelte`: lo que mueve la cámara va dentro de `.rosco__plano`; los textos y marcadores, fuera. `--giro` gira el rosco y `--atencion` mueve el foco.
- Luz: `ambiente.ts` da el color de cada temática (fijo, calculado con su nombre y nunca rojo) y la tensión de los últimos 40 s. Con la cámara clásica no cambia.

### Suelo del escenario

- `escenaDe` (`ambiente.ts`) dice qué se ve: `menu`, `rosco` o `futbol`. `Escenario.svelte` lo pone en `<html>` como `data-escena`, en las dos ventanas, sin datos nuevos en la vista.
- `.stage__floor` solo se ve con `rosco`. Dentro van `.stage__suelo` (el dibujo de cada decorado), `.stage__horizonte` y `.stage__halo`. Solo se animan opacidad, posición y escala.
- `--alto-suelo` marca el horizonte: al pie del rosco, y más abajo en la pantalla del concursante.
- El halo late con `--tension`; con la cámara clásica no, como el resto de la luz.
- En los menús, `.stage__vineta` (color `--vineta` de cada decorado). En Retro tapa además el ocaso, también en el fútbol.

### Temas visuales

- En el código son **decorados**, porque `tema` es el de los futbolistas: `plato` (el de siempre), `teatro`, `espacio`, `retro`, `dia` (el único claro) y `navidad`. Elegidos por David.
- Van como atributo `data-decorado` en `<html>`. Se eligen en Ajustes, se recuerdan en `localStorage` y viajan en la `VistaPublica` hasta el concursante.
- Todos los colores salen de las variables de `decorados.css`. **No escribir colores sueltos en los demás estilos:** usar la variable, o `rgb(from var(--x) r g b / 0.4)` para darle transparencia.
- Verde, rojo y borde dorado significan lo mismo en todos, y en los últimos segundos el fondo va siempre al rojo.
- Fuera del plató, la temática solo tiñe un poco la luz; en `dia`, nada.
- Texto sobre una ficha de color: `--sobre-ficha`, no `--ink`, que en `dia` es oscuro.
- Para añadir uno: `DECORADOS` en `vista.ts` y en `electron/vista.js`, sus variables en `decorados.css` y el nombre en `Ajustes.svelte`.

### Decorado de Navidad

- `Paisaje.svelte` (SVG dentro del escenario): abetos nevados, cabaña, los Reyes a contraluz y Papá Noel, que cruza el cielo. Pedido por David. Durante la partida queda al 50 %, sin trineo ni estrella; en el fútbol no sale.
- El centro y la zona de la lista del menú van sin dibujos claros detrás, para que se lea el texto.
- `Nieve.svelte` (lienzo, dentro del escenario) y `Guirnalda.svelte` (dentro de `.rosco__plano`, solo en el rosco). Las dos ventanas las ponen según `vista.decorado`.
- La nevada fuerte sale cuando hay confeti (`confetiPara`) y dura unos segundos, para que se pueda leer el repaso.
- La guirnalda brilla menos que la letra en juego y corre en los últimos 10 s. El burdeos solo va en fondos oscuros y en el confeti, para que no parezca el rojo de fallo.
- `sonidos.vestir(decorado)`: en Navidad se suman cascabeles y campanas al empezar y al completar. Acierto y fallo suenan igual en todos.
- `temporada.ts`: del 1 de diciembre al 6 de enero. `AvisoNavidad.svelte` lo ofrece una vez por temporada (`localStorage`), sin robar el foco al menú.

### Sonidos y animaciones

- Salen de `detectarSucesos(antes, ahora)`, sin tocar el motor. Deshacer, pausar y continuar no producen sucesos.
- Los sonidos se crean por código, sin archivos. Solo suena la ventana del presentador; las animaciones y el confeti van en las dos.
- Silenciar: botón de altavoz siempre y tecla M solo en el modo familiar, porque en el individual hace falta para escribir.
- Con `prefers-reduced-motion` no hay confeti ni animaciones de jugada; los sonidos siguen.

## Modos de juego

El rosco tiene tres, que se eligen en el menú:

- **Familiar:** hay presentador y el concursante responde en voz alta. **El concursante no debe ver la definición**: la gracia es que el presentador la lea. Su pantalla solo enseña el rosco, la letra, el tipo de pista, el tiempo y los aciertos.
- **Individual:** juega una persona sola, sin presentador. Lee la definición en pantalla, escribe la respuesta y el juego la corrige.
  - No cuentan tildes, mayúsculas, signos ni un artículo delante, y valen las `alternativas`. La ñ sí cuenta. Una falta es un fallo.
  - Un intento por letra. Intro responde; con la caja vacía, pasa palabra.
  - Sin deshacer ni ver la respuesta. Las letras no son atajos.
  - Usa `ControlesIndividual.svelte`, `Sesion.responder` y `src/datos/correccion.ts`.
- **1 contra 1:** como el familiar, con dos jugadores por turnos. Ver "1 contra 1" más arriba.

Para que solo el presentador vea las preguntas hay dos vías: una segunda pantalla (Fase 2) o el móvil o tablet del presentador en la red de casa (aparcado). Con una sola pantalla (Fase 1) el concursante no debe mirar: se ven la definición y la respuesta.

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

- **Respuesta:** siempre a la vista en la pantalla del presentador.
- **Letra actual:** pulso suave de escala y brillo dorado que late. Visible desde el sofá, sin molestar.
- **Cambio de letra:** transición fluida. Respetar `prefers-reduced-motion`.
- **Últimos 10 s:** el marcador cambia de color y late.
- **Al llegar a 0:** se bloquean los controles y aparece la pantalla final.
- **Preparar la partida:** nombre, tiempo, temática y dificultad. Al principio filtran el banco local; después servirán para la IA.
- **Pantalla final:** aciertos, fallos, letras sin contestar, lista de respuestas falladas o pendientes, "Jugar otra vez" y "Volver al inicio".

## Hoja de ruta

- **Fase 0 – Base:** CLAUDE.md, herramientas, motor con máquina de estados y tests, reorganización de carpetas.
- **Fase 1 – Modo familiar en una pantalla:** todo lo anterior, más un banco local de preguntas originales (al menos 2 por letra, temática "general") y rosco aleatorio en cada partida.
- **Fase 2 – Dos ventanas y dos modos:** pantalla del público (completa, detecta el segundo monitor) y panel del presentador, sincronizados con el motor. La definición y la respuesta solo llegan al panel del presentador. Se añade el modo individual y el selector de modo.
- **Fase 3 – Sonidos y animaciones:** acierto, fallo, pasar, cuenta atrás y rosco completado con confeti. Silenciar con M. Sonidos propios o de licencia libre, en local.
- **Fase 4 – Gestión de preguntas:** editor, paquetes por temática, importar/exportar JSON y evitar repetir preguntas recientes.
  - Bloque 1: preguntas propias en un archivo local (con copia de la versión anterior), temáticas incompletas rellenadas con General y memoria de las preguntas que ya han salido.
  - Bloque 2: editor con lista, filtros y formulario; corregir u ocultar las del juego; importar y exportar.
  - Bloque 3: 125 preguntas más en General, hasta 10 por letra, con sinónimos.
- **Fase 5 – Preguntas con IA:** rosco completo con la API de Claude según temática, dificultad y edad.
  - Llamada solo desde el proceso principal. Clave guardada con `safeStorage`, nunca en el renderer, los logs ni el repo.
  - Validar el JSON: la respuesta empieza por o contiene la letra, la definición no incluye la respuesta y no hay duplicados. Regenerar solo las letras inválidas.
  - Guardar los roscos generados y recurrir al banco local si no hay conexión.
- **Fase 6 – Menú inicial e interfaz nueva** (pedido por David). Va después de la IA, que es la prioridad, y antes de los modos nuevos, que necesitan un sitio desde el que elegirse.
  - **Menú inicial** (hecho): El rosco (Familiar o Individual), Preguntas, Crear con IA y Ajustes. Puntuaciones y 1 contra 1 se añadieron en la Fase 7, y Fútbol en la 8. David eligió mezclar dos prototipos, con una animación de entrada.
  - **Partida** (hecho): tres cámaras a elegir en Ajustes, y luz que cambia con la temática y con el tiempo. David pidió conservar las tres.
  - Debe seguir funcionando con teclado, con `prefers-reduced-motion` y sin dependencias nuevas sin preguntar.
- **Fase 7 – Puntuaciones y 1 contra 1** (pedido por David):
  - **Puntuaciones** (hecho): guardar cada partida en un archivo local (jugador, fecha, modo, temática, nivel, aciertos, fallos y tiempo restante). Récord de cada jugador y clasificación, separados por modo y nivel para que sean comparables. Aviso de "¡Nuevo récord!" al terminar.
  - **1 contra 1** (hecho, solo con presentador): 2 jugadores o equipos con un rosco y un reloj cada uno. Pasar palabra o fallar detiene tu reloj y cede el turno (confirmado por David); con un acierto sigues tú. Gana quien tenga más aciertos; con empate, menos fallos y después más tiempo restante.
    - Las mismas letras para los dos, con preguntas distintas. El otro reloj arranca al pulsar "Continuar" (aprobado por David).
    - Pendiente, si David lo pide: jugarlo sin presentador, escribiendo los dos.
- **Fase 8 – Modo fútbol** (pedido por David): como el rosco, pero con un once. 11 posiciones sobre un campo propio y, en cada una, una pista para adivinar al futbolista.
  - Bloques 1 a 3 (hechos): casillas con nombre, formaciones 4-3-3, 4-4-2 y 3-5-2, campo, modos familiar e individual y puntuaciones aparte.
  - Aprobado por David: adivinar al futbolista, elegir formación, clubes y competiciones solo como texto, sobre todo desde los años 90 y 90 s por partida.
  - Bloque 4 (hecho): 1 contra 1, con la misma formación y futbolistas distintos, aprovechando los turnos del rosco.
- **Fase 9 – Extras:** estadísticas y temas visuales.
  - Hecho: en el fútbol, solo futbolistas masculinos, estadísticas por jugador y fútbol con IA (probado con un servidor simulado) y cuatro temas visuales además del plató.
  - Aparcado por David, no proponerlo de nuevo salvo que lo pida: móvil o tablet como panel del presentador (la doble pantalla ya le funciona bien), modo infantil y lectura con voz.

### Camino de la V1.0

Pedido por David. Cada fase se planifica por bloques y no se programa hasta que apruebe el plan.

**Orden decidido por David el 17 de diciembre de 2026: el gran rediseño de la interfaz y la Noche de concurso se dejan para el final.** Sustituye al del 16 de diciembre. Ya hechos: nombre nuevo (Sabelotodo), equipos y perfiles, el árbol y Pulsadores. El detalle de cada cosa está en las fases de abajo. Lo marcado con (P) es propuesta de Claude y falta que David la apruebe.

#### Etapa A: completar los juegos y lo pendiente

1. **Cerrar lo abierto:** arreglar lo que salga de la prueba con móviles reales de Mecha corta y Pulsadores.
2. **Modos nuevos elegidos por David** (ver su apartado): La Subasta, Desactiva la Bomba, Enigma, La Intro Imposible y Mímica Contrarreloj.
3. **Comodines del rosco**, opcionales.
4. **Después:** rosco por relevos, Vestuario (editor de futbolistas), «Cinco alturas», música ambiente por código y repetición del rosco.

#### Etapa B: el gran rediseño (al final de la V1.0)

La mejora más grande del proyecto. **Antes de programar, prototipos para comparar y aprobación de David.** El concepto del escenario actual le gusta, pero debe mejorar mucho. Los prototipos que ya hay están en `prototipos/`.

- **Interfaz general:** una pantalla principal de verdad, más potente que el menú actual, con animación de inicio nueva. **Cada juego con su pantalla propia** y animación de entrada; no se juega desde el menú. Decorados elegibles como ahora. **El modo Navidad tiene que seguir**, con el aviso de temporada que propone activarlo y deja elegir. La nueva interfaz llega a las tres pantallas: presentador, salón y móviles (adaptando el estilo de móvil actual).
- **Noche de concurso con formato de programa en directo**, no minijuegos uno detrás de otro: elección y presentación de equipos o participantes, marcador siempre visible con animaciones fluidas, recuento tras cada ronda, animaciones de ganadores y eliminados, y transiciones animadas entre pruebas. Falta decidir cómo puntúa cada juego y cómo se gana.
- **Mini mundo:** un pequeño mundo visual, familiar y divertido donde viven los juegos y se juega la Noche de concurso. **Debe servir de base para el modo Tablero (V2.0)**, así que se diseña para que el tablero pueda vivir dentro. Respeta los decorados, incluido el de Navidad.
- Todo el diseño es propio: sin personajes, logotipos, músicas ni formatos reconocibles de programas reales.

#### Después de la Etapa B

Instalador de la V1.0, fase de pulido 1.0.x y V2.0 (modo Tablero, entre otros).

Fuera de la V1.0 porque David no los eligió: Tanda de penaltis, Letra a letra como juego propio y la IA en local.

#### Modos nuevos elegidos por David

Del 16 de diciembre de 2026. **Todos se juegan también por separado**, no solo dentro de la Noche de concurso. No programar ninguno hasta que apruebe sus reglas.

- **Pulsadores:** hecho (ver su apartado).
- **La Subasta:** hecha (ver su apartado).
- **Desactiva la Bomba:** hecha (ver su apartado).
- **Enigma:** hecho (ver su apartado).
- **La Intro Imposible:** reconocer canciones por un fragmento. (P: con la música que tenga el usuario en su ordenador y melodías de dominio público hechas por código. Nunca canciones con derechos dentro de la app ni del repositorio.)
- **Mímica Contrarreloj:** hecha (ver su apartado).
- **Sin pasarse** (hecho; antes «Adivinar el precio», pedido por David el 18 de diciembre de 2026): acertar el precio de objetos sin pasarse. Prueba de estimación e intuición.
- **Palabras vetadas** (hecho; antes «Explicar sin decir», pedido por David el 18 de diciembre de 2026): explicar un concepto sin usar unas palabras vetadas. Es la «Prohibido decirlo» de la V2.0, que pasa aquí.

#### V2.0

- **Modo Tablero:** el otro gran modo de juego, aparte de la Noche de concurso. Pedido por David como gran mejora de la app. Sin diseñar.

- **Fase 10 – Navidad y suelo** (prioridad: estrenarla en Nochebuena):
  1. **Suelo del escenario** (`.stage__floor`) (hecho):
     - Solo se ve durante la partida (listo, jugando, pausa y fin), también en la pantalla del concursante. Fuera de ella, opacidad 0 y desplazado hacia abajo; al empezar sube y se enciende en unos 600 ms.
     - Sin los dos bordes de elipse: degradado radial suave bajo el rosco y una sola línea de horizonte que se desvanece hacia los lados con `mask-image`.
     - Halo estrecho bajo el rosco, del color de la temática, que late con la tensión de los últimos segundos.
     - En el fútbol no se muestra. En los menús, una viñeta oscura suave en lugar del suelo.
     - Respetar los cinco decorados y `prefers-reduced-motion`.
  2. **Decorado `navidad`** (hecho)**:** nieve suave (más al completar el rosco), guirnalda de luces cálidas alrededor del rosco que se acelera en los últimos 10 s, y paleta azul noche, dorado, blanco y burdeos. Nada de rojo ni verde vivos en la decoración. Cascabeles y campanas por código. Opcional: proponer activarlo al abrir la app entre el 1 de diciembre y el 6 de enero.
  3. **Temática «Navidad»** (hecha, sin fútbol) en el banco local: preguntas originales sobre tradiciones, comida, invierno y cultura navideña, con al menos 2 por letra y nivel. Un tema navideño de fútbol, solo si cada dato se contrasta con una fuente.
  4. **Doce campanadas** (hecho)**:** 12 preguntas rápidas, una por campanada, con cuenta atrás que suena a reloj; cada acierto es una uva. Funciona con presentador.
  5. **Submenús** (hecho). El amigo invisible se hizo y David lo descartó: no volver a proponerlo.
- **Fase 11 – Equipos y minijuegos:**
  - Perfiles y equipos con color y avatar.
  - Pulsadores con teclas y mandos (Gamepad API).
  - **Pulsador:** el primero que pulsa responde y el fallo rebota.
  - **Mímica Contrarreloj:** con la palabra solo en el panel del presentador.
  - **Tanda de penaltis:** 5 preguntas de fútbol por equipo.
  - **Letra a letra:** la respuesta se destapa poco a poco.
  - **Rosco por relevos** y comodines en el rosco.
- **Fase 12 – Noche de concurso e interfaz viva:**
  - Rondas encadenadas, con marcador de la noche y un rosco final.
  - View Transitions entre pantallas y micro-animaciones de acierto, fallo y pasar.
  - Vista de sofá con textos grandes, música ambiente por código y repetición final del rosco con el historial.
- **Fase 13 – Vestuario:**
  - Editor manual de futbolistas como el de preguntas: lista con filtros, formulario, contador de plantilla por tema, corregir u ocultar los del juego, importar y exportar, y revisión de lo que trae la IA.
  - Temas con amigos o familia en lugar de futbolistas. Sus nombres no se envían a la API de Claude.
- **Fase 14 – IA gratis en local:**
  - Primero, prueba de calidad con Ollama y Gemma 4 E4B (API en `localhost:11434`).
  - Si convence: proveedores en `electron/ia.js` (Claude y Local) con los mismos `ENCARGO`, esquemas y revisión, y modelo integrado con `node-llama-cpp` en un proceso aparte, descargado desde la app a `userData`.
  - Gemini gratis queda descartado por sus condiciones en Europa y con menores.
- **Puerta de la V1.0:** tests y tipos en verde, instalador generado, y probada con dos monitores reales y en una partida en familia.
- **Después:** fase de pulido 1.0.x y V2.0: modo Tablero, Letra en juego, Prohibido decirlo, Verdad o bulo, Trayectoria, y Antes o después.

### Juegos nuevos pedidos por David

No programar ninguno hasta que apruebe su plan.

- **La bomba** («Mecha corta», plan aprobado y en marcha): se eligen temática, dificultad, número de jugadores, vidas de cada uno y tiempo para contestar. Se responde por turnos; quien falla o agota el tiempo pierde una vida, y gana el último que quede. **Cada jugador contesta desde su móvil.** Esto adelanta los móviles de la V2.0; el móvil como panel del presentador sigue aparcado.
- **Juego del árbol de Navidad:** hecho (ver «El árbol»).
- **«Cinco alturas»:** hecho (ver su apartado), de momento sin la apuesta final.

### Ideas por decidir

Propuestas de Claude, sin aprobar ni asignar a una fase. Los perfiles, los comodines, los textos grandes y la noche con varios jugadores ya están en las Fases 11 y 12. Preguntar a David antes de hacer ninguna.

- **Recordar los ajustes** del inicio al cerrar la app.
- **Ventaja entre edades:** en el 1 contra 1, tiempo y nivel distintos para cada jugador, para que un niño juegue contra un adulto.
- **Repasar los fallos:** un rosco hecho con las preguntas que has fallado.
- **Rosco del día:** el mismo para toda la familia cada día, con racha de días jugados.
- **Marcar una pregunta como mala** desde el repaso, para corregirla después en el editor.
- **Casi acertado:** en el modo individual, avisar de una errata de una sola letra en vez de contarla como fallo.
- **Accesibilidad:** símbolos además de colores para personas daltónicas.
- **Logros** y resumen de la partida como imagen para compartir.
