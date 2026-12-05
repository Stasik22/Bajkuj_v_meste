/* =========================================================
   Registrácia záujmu – zvýraznenie zvoleného bicykla, odoslanie na server
   a obrazovka „Odoslané"
   ========================================================= */
(function () {
  "use strict";

  var form = document.querySelector("[data-reg-form]");
  var bikeName = document.querySelector("[data-selected-bike]");
  var bikePhoto = document.querySelector("[data-selected-photo]");
  var options = form.querySelectorAll('input[name="typ"]');
  var PHOTOS = {
    mestsky: "../assets/photos/bike-city.jpg",
    juniorsky: "../assets/photos/bike-junior-yellow.jpg",
    seniorsky: "../assets/photos/bike-senior-red.jpg"
  };

  options.forEach(function (input) {
    input.addEventListener("change", function () {
      options.forEach(function (o) {
        o.closest(".bike-option").classList.toggle("is-selected", o.checked);
      });
      bikeName.textContent = input.closest(".bike-option").querySelector(".bike-option__name").textContent + " bicykel";
      bikePhoto.src = PHOTOS[input.value];
    });

    /* Typ z detailu bicykla: registracia-zaujmu.html?typ=juniorsky */
    if (input.value === Api.param("typ")) {
      input.checked = true;
      input.dispatchEvent(new Event("change"));
    }
  });

  Api.onValid(
    form,
    async function () {
      var f = form.elements;
      var request = {
        renter_kind: f.najomca.value,
        first_name: f.meno.value.trim(),
        last_name: f.priezvisko.value.trim(),
        email: f.email.value.trim(),
        phone: f.telefon.value.trim(),
        birth_date: Api.isoDate(f.datum.value),
        residence: f.pobyt.value,
        street: f.ulica.value.trim(),
        postal_code: f.psc.value.trim(),
        bike_type: f.typ.value,
        accept_terms: f.vop.checked,
        accept_gdpr: f.gdpr.checked
      };
      /* otvorené dvojklikom (file:) – bez servera sa žiadosť len zapamätá v prehliadači */
      var result = BajkujState.isLocalFile()
        ? { code: "—", created_at: new Date().toISOString() }
        : await Api.post("/interest", request);
      BajkujState.saveRequest(f.typ.value);
      BajkujState.apply();
      document.querySelector('[data-view="form"]').hidden = true;
      var done = document.querySelector('[data-view="success"]');
      /* skutočné údaje namiesto ukážkových z HTML; e-maily zatiaľ neposielame */
      done.querySelector(".state-card__text").textContent =
        "Vašu registráciu sme prijali a uložili. Keď bude bajk pripravený, pošleme vám inštrukcie na " +
        f.email.value.trim() + ".";
      var label = function (source) {
        return window.BajkujI18n ? window.BajkujI18n.t(source) : source;
      };
      var values = {};
      values[label("Číslo žiadosti")] = result.code;
      values[label("Typ bicykla")] = Api.TYPE_NAMES[f.typ.value];
      values[label("Dátum odoslania")] = Api.date(result.created_at);
      done.querySelectorAll(".state-card__row").forEach(function (row) {
        var value = values[row.querySelector("dt").textContent.trim()];
        if (value) {
          row.querySelector("dd").textContent = value;
        }
      });
      done.hidden = false;
      window.scrollTo(0, 0);
      done.querySelector("[data-focus-target]").focus();
    },
    {
      fields: {
        renter_kind: "najomca",
        first_name: "meno",
        last_name: "priezvisko",
        phone: "telefon",
        birth_date: "datum",
        residence: "pobyt",
        street: "ulica",
        postal_code: "psc",
        bike_type: "typ",
        accept_terms: "vop",
        accept_gdpr: "gdpr"
      },
      allowAnonymous: true
    }
  );

  /* „Upozorniť ma" – e-mail na upozornenie, keď sa registrácia obnoví */
  var notify = document.querySelector("form.notify");
  if (notify) {
    Api.onValid(
      notify,
      async function () {
        var result = await Api.post("/notify-me", { email: notify.elements.email.value.trim() });
        notify.reset();
        Api.alert(notify, result.detail, { kind: "success" });
      },
      { allowAnonymous: true }
    );
  }
})();
