# Sabelotodo

Juegos de preguntas para la familia. El principal está inspirado en la prueba final de los concursos de televisión tipo "rosco":
un círculo con las letras del abecedario y una definición por letra que hay que acertar antes de que se acabe el tiempo.

Proyecto personal sin relación con ningún programa ni cadena; no usa logotipos ni marcas.

Es una app de escritorio hecha con [Electron](https://www.electronjs.org/): el juego está escrito en TypeScript y [Svelte](https://svelte.dev/), Vite lo compila y Electron lo abre en su propia ventana.

## Requisitos

- Node.js 22.12 o superior de la rama 22, o Node.js 24 o superior

## Cómo ejecutarlo

```bash
npm install     # solo la primera vez
npm start       # compila y abre el juego
npm test        # tests
npm run tipos   # comprobación de tipos
```

En el menú: flechas o rueda para moverte, `Intro` para entrar, la letra de cada opción para ir directamente y `Esc` para volver.

Atajos: `F11` pantalla completa, `Esc` para salir de ella, `F12` herramientas de desarrollo (solo en modo desarrollo).

## Modos de juego

- **Familiar:** una persona lee las definiciones y controla el rosco; el concursante responde en voz alta.
- **Individual:** lees la definición, escribes la respuesta y el juego la corrige. No importan las tildes, las mayúsculas ni el artículo. `Intro` responde y, con la caja vacía, pasa palabra.
- **1 contra 1:** dos jugadores, con un rosco y un reloj cada uno, y alguien que lee y controla. Con un acierto sigues; si fallas o pasas palabra, tu reloj se para y le toca al otro, que empieza al pulsar "Continuar". Los dos tienen las mismas letras con preguntas distintas. Gana quien tenga más aciertos; con empate, menos fallos, y después más tiempo. En la revancha empieza el otro.

## Fútbol

Como el rosco, pero con un once sobre el campo: 11 posiciones y, en cada una, una pista para adivinar a un futbolista. Se empieza por la portería y se acaba en la delantera, y las posiciones que pasas vuelven en la siguiente vuelta.

- Formaciones 4-3-3, 4-4-2 y 3-5-2, y 90 segundos por partida, que se pueden cambiar.
- Modos familiar, individual y 1 contra 1, con los mismos controles que el rosco. Al escribir basta con el apellido.
- En el 1 contra 1, cada jugador tiene su once y su reloj: la misma formación con futbolistas distintos.
- Futbolistas propios creados con IA: en **Preguntas → Crear con IA** eliges un tema, revisas los 13 que escribe y corriges o quitas los que estén mal. Después salen en "Futbolistas" al preparar la partida. Los puestos que falten se completan con los del juego.
- 124 futbolistas, sobre todo desde los años 90. No hay escudos, fotos ni colores de equipos.

## Doce campanadas

Está en **Jugar** del 1 de diciembre al 6 de enero, o todo el año con el tema visual de Navidad. Suenan los cuartos y llegan 12 preguntas rápidas, una por campanada. Cada acierto a tiempo es una uva.

- Alguien lee y controla con las mismas teclas del modo familiar: acierto, fallo, pausa y silenciar. `Ctrl+Z` corrige la última uva. Aquí no se pasa palabra.
- De 5 a 20 segundos por pregunta, 10 si no se cambia.
- La pantalla del concursante enseña las uvas, el reloj y la letra, nunca la pregunta.

## Pulsadores

De 2 a 8 jugadores y un presentador. Cada uno entra con su móvil, como en Mecha corta, y lo usa de pulsador. También se puede jugar con el teclado, hasta 4, con las teclas 1, 4, 7 y 0.

El presentador lee la pregunta y abre los pulsadores con la barra espaciadora. El primero que pulsa tiene 8 segundos para contestar en voz alta. Si falla, pierde un punto y la pregunta queda para los demás. Está en **Jugar → Pulsadores**.

## La Subasta

De 2 a 4 jugadores o equipos y un presentador. Sale un tema, por ejemplo «películas de Pixar», y se puja en voz alta cuántas se es capaz de decir. El presentador apunta cada puja y la pantalla grande la enseña. Quien gana la puja tiene que decirlas antes de que se acabe el tiempo: si llega, gana lo pujado, y si no, lo pierde.

El presentador ve la lista de respuestas válidas: puede escribir lo que dicen o tocarlo en la lista, y dar por buena una que no esté. Las rondas (de 3 a 15) y el tiempo (de 20 a 120 segundos) se eligen antes de empezar. Hay 41 temas, 5 de ellos de Navidad. Está en **Jugar → La Subasta**.

## Mímica Contrarreloj

De 2 a 4 equipos y un presentador. En cada turno, alguien del equipo mira la palabra en el panel del presentador y la representa sin hablar; su equipo tiene que adivinar todas las que pueda antes de que se acabe el tiempo. Cada acierto es un punto, y pasar no resta. La pantalla grande enseña solo la categoría, el reloj y las palabras acertadas.

Antes de empezar se eligen las palabras (General o Navidad), el nivel, los turnos de cada equipo (de 1 a 5) y el tiempo de cada turno (de 30 a 120 segundos). Hay unas 200 palabras. Está en **Jugar → Mímica Contrarreloj**.

## Desactiva la Bomba

De 1 a 4 equipos y un presentador. En su turno, cada equipo tiene delante una bomba con cables y una cuenta atrás. El presentador lee preguntas: cada acierto corta un cable y cada fallo quita 10 segundos. Si cortan todos, la bomba queda desactivada, suman sus puntos y llega otra, con un cable más y preguntas más difíciles. Si se acaba el tiempo, explota y le toca al siguiente equipo.

Se eligen la temática, las bombas por turno (de 2 a 5), los turnos de cada equipo y el tiempo de cada bomba. Está en **Jugar → Desactiva la Bomba**.

## Enigma

De 1 a 4 equipos y un presentador. En su turno, cada equipo ve en la pantalla grande una palabra en clave: al revés, con números, desordenada, con el abecedario corrido o con símbolos. Sin pistas vale 3 puntos; cada pista (la definición, y después la primera y la última letra) resta uno. Si no lo sacan a tiempo, los demás pueden robarlo por un punto.

Se eligen la temática, el nivel, los enigmas de cada equipo y el tiempo. Está en **Jugar → Enigma**.

## Cinco alturas

De 1 a 4 equipos y un presentador. Un tablero de 5 categorías con 5 alturas cada una: fácil vale 1 punto y extremo, 5. Por turnos, cada equipo elige una carta y contesta antes de que se acabe su tiempo. Si falla, los demás pueden robarla por la mitad. Cada equipo juega las cartas que se elijan al empezar, así que no hace falta acabar el tablero.

Hay 9 categorías, una de ellas de Navidad, y cada partida sortea 5. Está en **Jugar → Cinco alturas**.

## Mecha corta

De 2 a 12 jugadores, cada uno con su móvil en el wifi de casa. No hay que instalar nada: se apunta con la cámara al código QR de la pantalla.

La bomba la tiene un jugador y la pregunta sale en su móvil. Puede probar varias respuestas hasta que se acabe la mecha. Si acierta, pasa la bomba; si explota, pierde una vida. La mecha es más corta en cada vuelta y gana quien quede al final.

Antes de empezar se eligen la temática, la dificultad, las vidas y los segundos de mecha. Está en **Jugar → Mecha corta**. La primera vez, Windows pregunta si deja usar la red: hay que aceptar en las redes privadas.

## Tus preguntas

En **Preguntas → Mis preguntas** está el editor. Puedes crear temáticas con pocas letras: las que falten se completan con General. Las preguntas se guardan en tu ordenador, aparte del juego, y se pueden exportar a un archivo para compartirlas.

## Puntuaciones

Si escribes un nombre antes de jugar, la partida se guarda al terminar. En **Puntuaciones** están la clasificación y las partidas de cada jugador. Solo se comparan partidas del mismo juego, modo, dificultad y tiempo. Ganan más aciertos; con empate, menos fallos, y después más tiempo restante.

El botón **Estadísticas** enseña, para cada jugador y juego, su porcentaje de aciertos, su media, su mejor racha de días, los duelos ganados y la evolución de las 20 últimas partidas. También pinta sobre el rosco o el campo cómo se le da cada letra o puesto; eso empieza a contar desde esta versión.

## Controles del modo familiar

| Acción | Teclas |
| --- | --- |
| Empezar | `Intro` |
| Acierto | `A` o `→` |
| Fallo | `F` o `←` |
| Pasar palabra | `Espacio` |
| Deshacer | `Ctrl+Z` |
| Pausa / continuar | `P` |
| Silenciar | `M` o el botón del altavoz |

## Jugar con dos pantallas

1. Conecta la tele o el segundo monitor y, en Windows, elige **Extender** (Win+P). Con "Duplicar" se verían las preguntas.
2. En el menú, elige **Jugar**, **El rosco** y **Familiar**, y pulsa **Abrir pantalla del concursante en el otro monitor**.

Sin segundo monitor se abre como una ventana normal.

## Generar el ejecutable para Windows

```bash
npm run dist
```

Crea en la carpeta `dist/`:

- `Sabelotodo Setup x.y.z.exe`: instalador con acceso directo.
- `Sabelotodo x.y.z.exe`: versión portable, se ejecuta sin instalar.

## Estructura

```
.
├── electron/
│   ├── main.js          # Arranque de la app
│   ├── ventanas.js      # Ventanas del presentador y del concursante
│   ├── vista.js         # Filtra lo que recibe el concursante
│   ├── preload-*.js     # Comunicación de cada ventana
│   └── protocolo.js     # Sirve el juego compilado con app://
├── src/
│   ├── index.html       # Página del presentador
│   ├── concursante.html # Página del concursante
│   ├── compartido/      # Lo que puede ver el concursante
│   ├── motor/           # Reglas de la partida, sin interfaz, y sus tests
│   ├── datos/           # Letras y formato de las preguntas
│   └── interfaz/        # Componentes Svelte, estilos y fuentes (licencia SIL OFL 1.1)
├── build/
│   └── icon.png         # Icono de la app
├── vite.config.mts
└── package.json
```

`compilado/` y `dist/` se generan solas y no se suben al repo.

## Estado actual

- App de escritorio con ventana propia, sin menú y con pantalla completa.
- Interfaz del rosco con 25 letras (sin K ni W) sobre fondo de plató.
- Motor de juego con turnos, vueltas, tiempo, pausa y deshacer, con tests.
- El rosco y los marcadores se dibujan a partir del motor.
- Controles con botones y teclado, tiempo en marcha, letra actual animada y aviso en los últimos 10 segundos.
- Modos familiar, individual y 1 contra 1.
- Modo fútbol: un once por adivinar, con tres formaciones.
- Doce campanadas: preguntas rápidas para Nochevieja.
- Mecha corta: el juego de la bomba, con los móviles.
- Pulsadores: el más rápido contesta.
- La Subasta: puja cuántas sabes decir de un tema, y dilas.
- Editor de preguntas: crear, corregir, ocultar, importar y exportar, con temáticas propias.
- Roscos y onces de fútbol creados con IA sobre la temática que elijas. Es lo único que usa internet y necesita una clave propia de la [API de Claude](https://platform.claude.com), de pago por uso; se guarda cifrada en el ordenador.
- Seis temas visuales, que se eligen en Ajustes: Plató, Teatro, Espacio, Retro, Día y Navidad, con nieve, guirnalda y paisaje. La pantalla del concursante usa el mismo.
- Tres cámaras para la partida, que se eligen en Ajustes: clásica, se inclina y primer plano. La luz cambia con la temática y se vuelve roja al acabarse el tiempo.
- Sonidos propios, animaciones en cada jugada y confeti al completar el rosco. El silencio se recuerda.
- Animación de entrada, menú principal y submenús, con sonido. La animación se salta con cualquier tecla y se puede quitar en Ajustes.
- Pantalla para preparar la partida: concursante, tiempo, temática y dificultad.
- 250 preguntas propias (10 por letra), 100 más de Navidad y un rosco aleatorio en cada partida.
- Pantalla del concursante: una segunda ventana con el rosco y la letra en grande, sin preguntas ni respuestas.
- El presentador ve siempre la respuesta correcta. Si el concursante puede ver esa pantalla, conviene abrir la suya en otro monitor.
- Pantalla final con los resultados y las respuestas falladas o pendientes para repasar.
