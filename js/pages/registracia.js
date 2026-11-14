/* =========================================================
   Registrácia účtu – ukazovateľ sily hesla (formulár sa nikam neodosiela)
   ========================================================= */
(function () {
  "use strict";

  var password = document.getElementById("a-heslo");
  var meter = document.querySelector("[data-strength]");
  var label = document.querySelector("[data-strength-label]");
  var LABELS = ["", "Slabé heslo", "Stredné heslo", "Silné heslo", "Veľmi silné heslo"];

  /* 0 = prázdne, 1–4 = slabé až veľmi silné; bez 8 znakov a číslice nikdy viac ako „slabé" */
  function strength(value) {
    if (!value) {
      return 0;
    }
    if (value.length < 8 || !/\d/.test(value)) {
      return 1;
    }
    var score = 2;
    if (/[a-záäčďéíĺľňóôŕšťúýž]/.test(value) && /[A-ZÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽ]/.test(value)) {
      score += 1;
    }
    if (value.length >= 12 || /[^A-Za-z0-9áäčďéíĺľňóôŕšťúýžÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽ]/.test(value)) {
      score += 1;
    }
    return score;
  }

  password.addEventListener("input", function () {
    var level = strength(password.value);
    meter.setAttribute("data-level", String(level));
    label.textContent = LABELS[level];
  });
})();
