/* =========================================================
   Platba za prenájom. Ktorý prenájom: ?prenajom=ID, inak prvý nezaplatený.
   Karta → hneď „Úspech"; bankový prevod → údaje a variabilný symbol.
   Uložené karty (karty.html) sa ponúknu ako možnosti, predvolená je zvolená.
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
  var cardTemplate = methodForm.querySelector("[data-card-option]");

  Api.whenReady(load());
  Api.whenReady(Api.get("/me/cards").then(renderCards));

  /* ---------- Uložené karty ako možnosti platby ---------- */

  function expiryText(card) {
    return String(card.exp_month).padStart(2, "0") + "/" + String(card.exp_year).slice(-2);
  }

  /* Každá platná uložená karta = jedna možnosť (predvolená je zvolená).
     Bez uložených kariet ostane jedna všeobecná „Platobná karta". */
  function renderCards(cards) {
    var usable = cards.filter(function (card) {
      return !card.is_expired;
    });
    var anchor = cardTemplate;
    usable.forEach(function (card, i) {
      var option = cardTemplate.cloneNode(true);
      var input = option.querySelector("input");
      input.checked = i === 0; /* server vracia predvolenú kartu prvú */
      input.setAttribute("data-card-id", card.id);
      input.setAttribute("data-label", card.label);
      option.querySelector(".option__name").textContent = card.label;
      option.querySelector(".option__note").textContent =
        (card.is_default ? "Predvolená · " : "") + "Platnosť " + expiryText(card);
      anchor.after(option);
      anchor = option;
    });
    if (usable.length) {
      cardTemplate.remove();
    }

    /* z karty.html sa po pridaní karty dá vrátiť späť na túto platbu */
    var link = methodForm.querySelector("[data-cards-link]");
    var here = window.location.pathname + window.location.search;
    link.href = "karty.html?next=" + encodeURIComponent(here);
    link.querySelector("[data-cards-link-text]").textContent = usable.length ? "Spravovať karty" : "Uložiť kartu";
  }

  function chosen() {
    return methodForm.querySelector('input[name="sposob"]:checked');
  }

  function methodLabel() {
    var input = chosen();
    if (method() === "transfer") {
      return "Bankový prevod";
    }
    return input.getAttribute("data-label") || "Platobná karta";
  }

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
    /* „Zrušiť rezerváciu" z Mojich prenájmov otvorí rovno potvrdenie zrušenia */
    if (rental.status === "pending_payment" && Api.param("zrusit")) {
      Steps.show("cancel");
    }
  }

  function showNothingToPay(text) {
    Api.alert(overview, text, {
      kind: "info",
      focus: false,
      link: { href: "platby.html", text: "Prejsť na platby" },
      before: overview.querySelector(".flow-actions")
    });
    /* platiť ani rušiť už nie je čo */
    overview.querySelectorAll("[data-go]").forEach(function (button) {
      button.hidden = true;
    });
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
    var body = { method: method() };
    var cardId = chosen().getAttribute("data-card-id");
    if (body.method === "card" && cardId) {
      body.card_id = Number(cardId);
    }
    var result = await Api.post("/rentals/" + rental.id + "/pay", body);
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
    Api.kv(success, "Spôsob platby", result.payment.card_label || "Platobná karta");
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
        Api.kv(failed, "Spôsob platby", methodLabel());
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

  /* ---------- Zrušenie nezaplatenej rezervácie (po potvrdení) ---------- */
  var cancelStep = main.querySelector('[data-step="cancel"]');
  var cancelButton = cancelStep.querySelector('[data-action="cancel-rental"]');

  cancelButton.addEventListener("click", async function () {
    cancelButton.disabled = true;
    Api.hideAlert(cancelStep);
    try {
      rental = await Api.post("/rentals/" + rental.id + "/cancel");
      main.querySelector("[data-cancelled-text]").textContent =
        "Prenájom " + rental.code + " sme zrušili a rezervovaný bajk uvoľnili.";
      /* aj prehľad platby (tlačidlo Späť) už ukazuje zrušený stav */
      Api.rentalBadge(overview.querySelector(".pay-head .badge"), rental.status);
      overview.querySelectorAll("[data-go]").forEach(function (button) {
        button.hidden = true;
      });
      Steps.show("cancelled", false);
    } catch (error) {
      Api.handleError(cancelStep, error, { alertBefore: cancelStep.querySelector(".flow-actions") });
    } finally {
      cancelButton.disabled = false;
    }
  });

  bank.querySelector('[data-action="copy-bank"]').addEventListener("click", function (event) {
    var button = event.currentTarget;
    navigator.clipboard.writeText(bank.dataset.copy || "").then(function () {
      button.textContent = "Skopírované";
    });
  });
})();
