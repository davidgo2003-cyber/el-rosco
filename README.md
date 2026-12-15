# El Rosco

Juego de preguntas inspirado en la prueba final de los concursos de televisión tipo "rosco":
un círculo con las letras del abecedario y una definición por letra que hay que acertar antes de que se acabe el tiempo.

Proyecto personal sin relación con ningún programa ni cadena; no usa logotipos ni marcas.

Es una app de escritorio hecha con [Electron](https://www.electronjs.org/): el juego está escrito en HTML, CSS y JavaScript, y Electron lo abre en su propia ventana.

## Requisitos

- Node.js 20 o superior

## Cómo ejecutarlo

```bash
npm install     # solo la primera vez
npm start       # abre el juego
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
│   └── main.js          # Proceso principal: crea la ventana de la app
├── src/                 # El juego
│   ├── index.html
│   ├── css/
│   │   ├── fonts.css    # Fuentes incluidas (funciona sin internet)
│   │   └── styles.css   # Plató, rosco, marcadores y controles
│   ├── js/
│   │   ├── letters.js   # Letras del rosco
│   │   └── main.js      # Dibujo del rosco y modo prueba
│   └── assets/fonts/    # Fredoka y Barlow (licencia SIL OFL 1.1)
├── build/
│   └── icon.png         # Icono de la app
└── package.json
```

## Estado actual

- App de escritorio con ventana propia, sin menú y con pantalla completa.
- Interfaz del rosco con 25 letras (sin K ni W) sobre fondo de plató.
- Marcadores de tiempo y aciertos.
- Modo prueba: al hacer clic en una letra cambia entre acierto, fallo y pendiente.
- Caja de respuesta y botones todavía desactivados.
