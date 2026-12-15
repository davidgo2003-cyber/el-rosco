(function () {
  "use strict";

  const LETTERS = window.ROSCO_LETTERS;

  const STATE_LABELS = { pending: "pendiente", correct: "acertada", wrong: "fallada" };
  const NEXT_STATE = { pending: "correct", correct: "wrong", wrong: "pending" };

  const list = document.getElementById("rosco-letters");
  const hint = document.getElementById("clue-hint");
  const hits = document.getElementById("hits");

  const discs = [];

  /* Dibuja las 25 letras repartidas en círculo, empezando arriba */
  function renderRosco() {
    const step = 360 / LETTERS.length;

    LETTERS.forEach(function (letter, i) {
      const item = document.createElement("li");
      item.className = "letter";
      item.style.setProperty("--angle", i * step + "deg");

      const disc = document.createElement("button");
      disc.type = "button";
      disc.className = "letter__disc";
      disc.textContent = letter;
      disc.dataset.index = String(i);
      disc.dataset.state = "pending";
      disc.style.setProperty("--i", String(i));
      updateLabel(disc);

      item.append(disc);
      list.append(item);
      discs.push(disc);
    });
  }

  function updateLabel(disc) {
    disc.setAttribute("aria-label", "Letra " + disc.textContent + ", " + STATE_LABELS[disc.dataset.state]);
  }

  function hintFor(letter) {
    return letter === "Ñ" ? "Contiene la Ñ" : "Empieza por " + letter;
  }

  function setCurrent(index) {
    discs.forEach(function (disc, i) {
      if (i === index) {
        disc.setAttribute("aria-current", "true");
      } else {
        disc.removeAttribute("aria-current");
      }
    });
    hint.textContent = hintFor(LETTERS[index]);
  }

  function updateHits() {
    hits.textContent = String(discs.filter(function (d) { return d.dataset.state === "correct"; }).length);
  }

  /* Modo prueba: cada clic marca la letra como actual y rota su estado */
  list.addEventListener("click", function (event) {
    const disc = event.target.closest(".letter__disc");
    if (!disc) return;

    disc.dataset.state = NEXT_STATE[disc.dataset.state];
    updateLabel(disc);
    setCurrent(Number(disc.dataset.index));
    updateHits();
  });

  renderRosco();
  setCurrent(0);
})();
