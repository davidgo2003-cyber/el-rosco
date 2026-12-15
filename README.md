# El Rosco

Juego de preguntas inspirado en la prueba final de los concursos de televisión tipo "rosco":
un círculo con las letras del abecedario y una definición por letra que hay que acertar antes de que se acabe el tiempo.

Proyecto personal sin relación con ningún programa ni cadena; no usa logotipos ni marcas.

## Cómo ejecutarlo

No necesita instalación. Abre `index.html` en el navegador.

Si prefieres un servidor local:

```bash
npx serve .
```

## Estructura

```
.
├── index.html        # Página del juego
├── css/
│   └── styles.css    # Plató, rosco, marcadores y controles
└── js/
    ├── letters.js    # Letras del rosco
    └── main.js       # Dibujo del rosco y modo prueba
```

## Estado actual

- Interfaz del rosco con 25 letras (sin K ni W) sobre fondo de plató.
- Marcadores de tiempo y aciertos.
- Modo prueba: al hacer clic en una letra cambia entre acierto, fallo y pendiente.
- Caja de respuesta y botones todavía desactivados.
