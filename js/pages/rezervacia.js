/* =========================================================
   Nový prenájom: výber → súhrn → zmluva → potvrdenie na serveri.
   Po potvrdení odkaz „Prejsť na platbu" nesie číslo prenájmu (platba.html?prenajom=ID).
   ========================================================= */
(function () {
  "use strict";

  var main = document.querySelector("main");
  var selectForm = main.querySelector('[data-step="select"] form');
  var summaryForm = main.querySelector('[data-step="summary"] form');
  var contract = main.querySelector('[data-step="contract"]');
  var success = main.querySelector('[data-step="success"]');
  var confirmButton = contract.querySelector('[data-action="confirm-rental"]');
  var startInput = selectForm.elements.zaciatok;
  var DAYS = 365;
  var user = null;

  function choice() {
    var start = Api.isoDate(startInput.value);
    return {
      type: selectForm.elements.typ.value,
      start: start,
      end: Api.addDays(start, DAYS - 1)
    };
  }

  function periodText(c) {
    return Api.date(c.start) + " – " + Api.date(c.end);
  }

  /* dnešný dátum ako predvolený začiatok + text „Prenájom skončí …" */
  function updateDates() {
    if (!/^\d{1,2}\. ?\d{1,2}\. ?\d{4}$/.test(startInput.value.trim())) {
      return;
    }
    var c = choice();
    Api.setText(main, "#rez-zaciatok-hint", "Prenájom skončí " + Api.date(c.end) + ".");
    var option = selectForm.querySelector('input[name="obdobie"][value="365"]');
    Api.setText(option.closest(".option"), ".option__note", periodText(c));
  }
  startInput.value = Api.date(Api.todayIso());
  updateDates();
  startInput.addEventListener("input", updateDates);

  Api.whenReady(
    Api.session.then(function (overview) {
      user = overview.user;
      if (overview.rental) {
        var href = overview.rental.status === "pending_payment" ? "platba.html?prenajom=" + overview.rental.id : "moj-prenajom.html";
        Api.alert(selectForm, "Už máte otvorený prenájom " + overview.rental.code + ". Nový si môžete vytvoriť po jeho skončení.", {
          kind: "warning",
          title: "Prenájom už máte",
          link: { href: href, text: "Zobraziť prenájom" },
          focus: false
        });
      }
    })
  );

  /* Krok 1 → súhrn a náhľad zmluvy podľa výberu */
  selectForm.addEventListener("form-valid", function () {
    var c = choice();
    var option = selectForm.querySelector('input[name="typ"]:checked').closest(".option");
    var name = user ? user.first_name + " " + user.last_name : "";

    Api.setText(summaryForm, ".bike-summary__title", Api.TYPE_NAMES[c.type]);
    summaryForm.querySelector(".photo-slot").src = Api.bikePhoto(c.type);
    Api.setText(summaryForm, ".bike-summary .badge", option.querySelector(".option__note").textContent.split("·")[0].trim());
    Api.kv(summaryForm, "Začiatok", Api.date(c.start));
    Api.kv(summaryForm, "Koniec", Api.date(c.end));
    Api.kv(summaryForm, "Nájomca", name);

    var terms = contract.querySelectorAll(".contract__term");
    terms.forEach(function (term) {
      var value = term.nextElementSibling;
      var label = term.textContent.trim();
      if (label === (window.BajkujI18n ? window.BajkujI18n.t("Nájomca") : "Nájomca") && user) {
        value.textContent = name + (user.street ? ", " + user.street + ", " + (user.postal_code || "") + " " + user.city : "");
      } else if (label === (window.BajkujI18n ? window.BajkujI18n.t("Predmet nájmu") : "Predmet nájmu")) {
        value.textContent = Api.TYPE_NAMES[c.type] + " so zámkom, č. [pridelí sa pri prevzatí]";
      } else if (label === (window.BajkujI18n ? window.BajkujI18n.t("Doba nájmu") : "Doba nájmu")) {
        value.textContent = DAYS + " dní, od " + Api.date(c.start) + " do " + Api.date(c.end);
      }
    });
  });

  /* Krok 3 → vytvorenie prenájmu na serveri */
  var sending = false;
  confirmButton.addEventListener("click", async function () {
    if (sending) {
      return;
    }
    sending = true;
    confirmButton.disabled = true;
    confirmButton.setAttribute("aria-busy", "true");
    Api.hideAlert(contract);
    var c = choice();
    try {
      var rental = await Api.post("/rentals", {
        bike_type: c.type,
        start_date: c.start,
        accept_terms: summaryForm.elements.vop.checked,
        accept_contract: summaryForm.elements.zmluva.checked
      });
      Api.kv(success, "Číslo prenájmu", rental.code);
      Api.kv(success, "Bajk", Api.TYPE_NAMES[rental.bike_type]);
      Api.kv(success, "Obdobie", Api.date(rental.start_date) + " – " + Api.date(rental.end_date));
      Api.kv(success, "Suma", Api.eur(rental.price_eur));
      success.querySelector('a[href^="platba.html"]').href = "platba.html?prenajom=" + rental.id;
      Steps.show("success");
      /* tlačidlo Späť v prehliadači už nevráti používateľa do formulára, ktorý by znova vytvoril prenájom */
      history.replaceState(null, "", "rezervacia.html?prenajom=" + rental.id);
    } catch (error) {
      confirmButton.disabled = false;
      Api.handleError(contract, error, { errorTitle: "Prenájom sa nepodarilo vytvoriť", alertBefore: contract.querySelector(".flow-actions") });
    } finally {
      sending = false;
      confirmButton.removeAttribute("aria-busy");
    }
  });
})();
