// Lo que comparten los tres prototipos: opciones, rosco, teclado y selector.
(() => {
  const LETRAS = [..."ABCDEFGHIJLMNÑOPQRSTUVXYZ"];
  const OPCIONES = [
    { letra: "J", nombre: "Jugar", texto: "En familia o a solas", color: "#ffc53a" },
    { letra: "U", nombre: "Uno contra uno", texto: "Dos roscos, dos relojes", color: "#ff6b7f" },
    { letra: "F", nombre: "Fútbol", texto: "Un once, once preguntas", color: "#3ddc84" },
    { letra: "P", nombre: "Preguntas", texto: "Crea las tuyas o pídeselas a la IA", color: "#62e0ff" },
    { letra: "R", nombre: "Récords", texto: "Las mejores partidas de cada uno", color: "#b79bff" },
    { letra: "A", nombre: "Ajustes", texto: "Sonido, pantalla y clave de la IA", color: "#ff9f5a" }
  ];
  const VERSIONES = [
    ["a-rosco.html", "A · El rosco es el menú"],
    ["b-plato.html", "B · El plató"],
    ["c-camara.html", "C · La cámara"],
    ["d-mezcla.html", "D · A y C, con entrada"]
  ];
  const paso = 360 / LETRAS.length;
  const raiz = document.documentElement;
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const crear = (etiqueta, clase, texto = "") => {
    const e = document.createElement(etiqueta);
    e.className = clase;
    e.textContent = texto;
    return e;
  };

  // --- Rosco ---
  const rosco = document.querySelector(".rosco");
  for (const [i, letra] of LETRAS.entries()) {
    const n = OPCIONES.findIndex((o) => o.letra === letra);
    const casilla = crear("div", "casilla");
    casilla.style.setProperty("--a", `${i * paso}deg`);
    casilla.style.setProperty("--i", i);
    const disco = crear(n < 0 ? "span" : "button", "disco", letra);
    if (n < 0) disco.setAttribute("aria-hidden", "true");
    else {
      casilla.dataset.opcion = n;
      casilla.style.setProperty("--suyo", OPCIONES[n].color);
      disco.setAttribute("aria-label", OPCIONES[n].nombre);
      disco.onclick = () => pulsar(n);
      casilla.append(crear("span", "rotulo", OPCIONES[n].nombre));
    }
    casilla.prepend(disco);
    rosco.append(casilla);
  }
  const centro = crear("div", "centro");
  centro.innerHTML = '<p class="centro__titulo"></p><p class="centro__texto"></p>';
  rosco.append(centro);

  // --- Estado ---
  const giroExtra = Number(document.body.dataset.giro ?? 0);
  let actual = 0;
  let dentro = false;
  let giro = 0;
  let espera = 0;
  const avisar = [];

  const haciaGiro = (destino) => (giro += ((((destino - giro) % 360) + 540) % 360) - 180);

  function pintar() {
    const o = OPCIONES[actual];
    haciaGiro(dentro ? 0 : giroExtra - LETRAS.indexOf(o.letra) * paso);
    raiz.style.setProperty("--giro", `${giro}deg`);
    raiz.style.setProperty("--color", o.color);
    document.body.dataset.estado = dentro ? "dentro" : "menu";
    document.querySelectorAll("[data-opcion]").forEach((e) => {
      e.toggleAttribute("data-actual", Number(e.dataset.opcion) === actual);
    });
    const juega = dentro && actual === 0;
    document.body.toggleAttribute("data-juega", juega);
    centro.children[0].textContent = juega ? "Empieza por A" : o.nombre;
    centro.children[1].textContent = juega
      ? "Insecto que vive en colmenas y fabrica miel."
      : dentro
        ? "Esta pantalla se diseñará en su fase."
        : o.texto;
    document.querySelectorAll("[data-nombre]").forEach((e) => (e.textContent = o.nombre));
    document.querySelectorAll("[data-texto]").forEach((e) => (e.textContent = o.texto));
    ayuda.textContent = dentro ? "Esc para volver al menú" : "Flechas para moverte, Intro para entrar";
    avisar.forEach((f) => f({ actual, dentro }));
  }

  function elegir(n) {
    if (dentro || espera) return;
    actual = (n + OPCIONES.length) % OPCIONES.length;
    pintar();
  }
  function entrar() {
    dentro = true;
    pintar();
  }
  // Un solo clic: primero la lleva al frente y después entra
  function pulsar(n) {
    if (dentro || espera) return;
    if (n === actual) return entrar();
    elegir(n);
    espera = setTimeout(() => ((espera = 0), entrar()), reducido ? 0 : 750);
  }
  function salir() {
    dentro = false;
    pintar();
  }

  // --- Teclado, rueda y ratón ---
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === "Escape" && dentro) return salir();
    const avance = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (avance) {
      e.preventDefault();
      return elegir(actual + avance);
    }
    if (e.key === "Enter" && !e.target.closest?.("a, button")) return dentro ? undefined : pulsar(actual);
    const n = OPCIONES.findIndex((o) => o.letra.toLowerCase() === e.key.toLowerCase());
    if (n >= 0) pulsar(n);
  });
  let ultimaRueda = 0;
  addEventListener("wheel", (e) => {
    if (e.timeStamp - ultimaRueda < 220 || Math.abs(e.deltaY) < 8) return;
    ultimaRueda = e.timeStamp;
    elegir(actual + Math.sign(e.deltaY));
  });
  if (!reducido)
    addEventListener("pointermove", (e) => {
      raiz.style.setProperty("--mx", (e.clientX / innerWidth) * 2 - 1);
      raiz.style.setProperty("--my", (e.clientY / innerHeight) * 2 - 1);
    });

  // --- Barra para cambiar de prototipo (no formaría parte del juego) ---
  const barra = crear("nav", "barra");
  for (const [href, texto] of VERSIONES) {
    const enlace = crear("a", "barra__enlace", texto);
    enlace.href = href;
    if (location.pathname.endsWith(href)) enlace.setAttribute("aria-current", "page");
    barra.append(enlace);
  }
  const ayuda = crear("p", "ayuda");
  const volver = crear("button", "volver", "Volver al menú");
  volver.onclick = salir;
  document.body.append(barra, volver, ayuda);

  window.Menu = { OPCIONES, pulsar, alCambiar: (f) => (avisar.push(f), f({ actual, dentro })) };
  pintar();
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add("lista")));
})();
