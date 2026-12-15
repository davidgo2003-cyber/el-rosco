# El Rosco

Juego de preguntas inspirado en la prueba final de los concursos de televisión tipo "rosco":
un círculo con las letras del abecedario y una definición por letra que hay que acertar antes de que se acabe el tiempo.

Proyecto personal sin relación con ningún programa ni cadena; no usa logotipos ni marcas.

Es una app de escritorio hecha con [Electron](https://www.electronjs.org/): el juego está escrito en TypeScript y [Svelte](https://svelte.dev/), Vite lo compila y Electron lo abre en su propia ventana.

## Requisitos

- Node.js 22.12 o superior de la rama 22, o Node.js 24 o superior

## Cómo ejecutarlo

```bash
npm install     # solo la primera vez
npm start       # compila y abre el juego
npm test        # tests del motor
npm run tipos   # comprobación de tipos
```

Atajos: `F11` pantalla completa, `Esc` para salir de ella, `F12` herramientas de desarrollo (solo en modo desarrollo).

## Generar el ejecutable para Windows

```bash
npm run dist
```

Crea en la carpeta `dist/`:

- `El Rosco Setup x.y.z.exe`: instalador con acceso directo.
- `El Rosco x.y.z.exe`: versión portable, se ejecuta sin instalar.

## Estructura

```
.
├── electron/
│   ├── main.js          # Proceso principal: crea la ventana de la app
│   └── protocolo.js     # Sirve el juego compilado con app://
├── src/
│   ├── index.html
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
- Todavía no se puede jugar: los controles y las preguntas llegan en la siguiente fase.
