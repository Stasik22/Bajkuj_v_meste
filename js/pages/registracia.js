/* =========================================================
   Registrácia účtu – ukazovateľ sily hesla a vytvorenie účtu na serveri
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

  /* Vytvorenie účtu – server používateľa rovno prihlási */
  var form = password.form;
  Api.onValid(
    form,
    async function () {
      var f = form.elements;
      /* otvorené dvojklikom (file:) – bez servera stačí správne vyplnený formulár */
      if (!BajkujState.isLocalFile()) {
        try {
          await Api.post("/auth/register", {
            first_name: f.meno.value.trim(),
            last_name: f.priezvisko.value.trim(),
            email: f.email.value.trim(),
            phone: f.telefon.value.trim(),
            password: f.heslo.value,
            accept_terms: f.vop.checked,
            accept_gdpr: f.gdpr.checked
          });
        } catch (error) {
          if (error.status === 409) {
            error.fields = { email: error.message }; /* e-mail už má účet → chyba pod e-mailom */
          }
          throw error;
        }
      }
      BajkujState.saveLogin();
      window.location.replace(Api.nextUrl("prehlad.html"));
    },
    {
      fields: {
        first_name: "meno",
        last_name: "priezvisko",
        phone: "telefon",
        password: "heslo",
        accept_terms: "vop",
        accept_gdpr: "gdpr"
      },
      allowAnonymous: true
    }
  );
})();
