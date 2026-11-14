/* =========================================================
   Platba za prenájom. Ktorý prenájom: ?prenajom=ID, inak prvý nezaplatený.
   Karta → hneď „Úspech"; bankový prevod → údaje a variabilný symbol.
   ========================================================= */
(function () {
  "use strict";

  var main = document.querySelector("main");
  var overview = main.querySelector('[data-step="overview"]');
  var methodForm = main.querySelector('[data-step="method"] form');
  var bank = main.querySelector('[data-step="bank"]');
  var success = main.querySelector('[data-step="success"]');
  var failed = main.querySelector('[data-step="failed"]');
  var rental = null;

  Api.whenReady(load());

  async function load() {
    var id = Api.param("prenajom");
    if (id && /^\d+$/.test(id)) {
      rental = await Api.get("/rentals/" + id).catch(function (error) {
        if (error.status === 404) {
          return null;
        }
        throw error;
      });
    } else {
      var rentals = await Api.get("/rentals");
      rental = rentals.find(function (r) {
        return r.status === "pending_payment";
      }) || null;
    }

    if (!rental) {
      showNothingToPay("Nemáte žiadny nezaplatený prenájom.");
      return;
    }
    fillOverview();
    if (rental.status !== "pending_payment") {
      var text = rental.status === "expired"
        ? "Rezervácia vypršala, pretože nebola zaplatená do " + Api.date(rental.payment_due) + "."
        : "Tento prenájom je už zaplatený.";
      showNothingToPay(text);
    }
  }

  function showNothingToPay(text) {
    Api.alert(overview, text, {
      kind: "info",
      focus: false,
      link: { href: "platby.html", text: "Prejsť na platby" },
      before: overview.querySelector(".flow-actions")
    });
    overview.querySelector('[data-go="method"]').hidden = true;
    if (rental) {
      Api.badge(overview.querySelector(".pay-head .badge"), rental.status === "expired" ? ["Vypršala", "neutral"] : ["Zaplatené", "success"]);
    } else {
      overview.querySelector(".pay-head").hidden = true;
      overview.querySelector(".kv").hidden = true;
      overview.querySelector(".total-bar").hidden = true;
    }
  }

  function fillOverview() {
    var price = Api.eur(rental.price_eur);
    Api.setText(overview, ".pay-head__title", Api.TYPE_NAMES[rental.bike_type]);
    Api.setText(overview, ".pay-head__sub", "Prenájom " + rental.code);
    Api.kv(overview, "Obdobie", Api.date(rental.start_date) + " – " + Api.date(rental.end_date));
    Api.kv(overview, "Splatnosť", Api.date(rental.payment_due));
    main.querySelectorAll(".total-bar__value").forEach(function (el) {
      el.textContent = price;
    });
    var payButton = methodForm.querySelector('[type="submit"]');
    payButton.lastChild.textContent = "Zaplatiť " + price;
  }

  function method() {
    return methodForm.elements.sposob.value === "prevod" ? "transfer" : "card";
  }

  async function pay() {
    var result = await Api.post("/rentals/" + rental.id + "/pay", { method: method() });
    rental = result.rental;
    if (result.bank) {
      Api.kv(bank, "Príjemca", result.bank.recipient);
      Api.kv(bank, "IBAN", result.bank.iban);
      Api.kv(bank, "Variabilný symbol", result.bank.variable_symbol);
      Api.kv(bank, "Suma", Api.eur(result.bank.amount_eur, true));
      bank.dataset.copy =
        "Príjemca: " + result.bank.recipient + "\nIBAN: " + result.bank.iban +
        "\nVariabilný symbol: " + result.bank.variable_symbol + "\nSuma: " + Api.eur(result.bank.amount_eur, true);
      Steps.show("bank");
      return;
    }
    Api.kv(success, "Suma", Api.eur(result.payment.amount_eur));
    Api.kv(success, "Spôsob platby", "Platobná karta");
    Api.kv(success, "Dátum", Api.dateTime(result.payment.paid_at));
    Api.kv(success, "Číslo platby", result.payment.code);
    Steps.show("success");
    /* po zaplatení už Späť v prehliadači nevedie znova na platbu */
    history.replaceState(null, "", "platba.html?prenajom=" + rental.id + "&zaplatene=1");
  }

  Api.onValid(methodForm, async function () {
    try {
      await pay();
    } catch (error) {
      if (error.status === 0 || error.status >= 500) {
        Api.kv(failed, "Suma", Api.eur(rental.price_eur));
        Api.kv(failed, "Spôsob platby", method() === "card" ? "Platobná karta" : "Bankový prevod");
        Steps.show("failed");
        return;
      }
      throw error; /* napr. už zaplatené – hlásenie vo formulári */
    }
  });

  /* „Skúsiť znova" po zlyhaní – rovnaký spôsob platby */
  failed.querySelector('[data-action="retry-pay"]').addEventListener("click", function () {
    methodForm.requestSubmit();
  });

  bank.querySelector('[data-action="copy-bank"]').addEventListener("click", function (event) {
    var button = event.currentTarget;
    navigator.clipboard.writeText(bank.dataset.copy || "").then(function () {
      button.textContent = "Skopírované";
    });
  });
})();
