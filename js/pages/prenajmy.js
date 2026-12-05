/* =========================================================
   Moje prenájmy – aktuálny prenájom a história
   ========================================================= */
(function () {
  "use strict";

  var main = document.querySelector("main");
  var OPEN = ["pending_payment", "active", "end_requested"];

  Api.whenReady(
    Api.get("/rentals").then(function (rentals) {
      var current = rentals.find(function (r) {
        return OPEN.indexOf(r.status) !== -1;
      });
      var history = rentals.filter(function (r) {
        return r !== current;
      });
      fillCurrent(current);

      Api.renderList(main.querySelector(".data-table tbody"), history, fillRow, "Zatiaľ žiadna história.");
      Api.renderList(main.querySelector(".history-cards"), history, fillCard, "Zatiaľ žiadna história.");
    })
  );

  function period(r) {
    return Api.date(r.start_date) + " – " + Api.date(r.end_date);
  }

  function bikeName(r) {
    return Api.TYPE_NAMES[r.bike_type] + (r.bike_number ? " č. " + r.bike_number : "");
  }

  function fillCurrent(rental) {
    var card = main.querySelector(".active-rental");
    var label = card.previousElementSibling;
    if (!rental) {
      card.hidden = true;
      label.hidden = true;
      var empty = document.createElement("p");
      empty.className = "list-empty";
      empty.innerHTML = 'Momentálne nemáte prenájom. <a class="link" href="rezervacia.html">Nový prenájom</a>';
      label.after(empty);
      return;
    }
    Api.setText(card, ".active-rental__title", rental.bike_number ? "Bajk č. " + rental.bike_number : "Bajk sa pridelí");
    Api.setText(card, ".active-rental__type", Api.TYPE_NAMES[rental.bike_type]);
    card.querySelector(".photo-slot").src = Api.bikePhoto(rental.bike_type);
    Api.rentalBadge(card.querySelector(".badge"), rental.status);
    Api.kv(card, "Obdobie", period(rental));
    Api.kv(card, "Zostáva", rental.days_left === null ? "—" : rental.days_left + " dní");

    var actions = card.querySelectorAll(".active-rental__actions a");
    if (rental.status === "pending_payment") {
      Api.kv(card, "Zostáva", "zaplaťte do " + Api.date(rental.payment_due));
      actions[0].href = "platba.html?prenajom=" + rental.id;
      actions[0].textContent = "Zaplatiť " + Api.eur(rental.price_eur);
      /* nezaplatenú rezerváciu sa dá zrušiť – potvrdenie je na stránke platby */
      actions[1].href = "platba.html?prenajom=" + rental.id + "&zrusit=1";
      actions[1].textContent = "Zrušiť rezerváciu";
    }
  }

  function fillRow(row, r) {
    var cells = row.children;
    cells[0].textContent = r.code;
    cells[1].textContent = bikeName(r);
    cells[2].textContent = period(r);
    cells[3].textContent = Api.eur(r.price_eur, true);
    Api.rentalBadge(cells[4].querySelector(".badge"), r.status);
    return row;
  }

  function fillCard(item, r) {
    Api.setText(item, ".history-card__title", bikeName(r));
    Api.rentalBadge(item.querySelector(".badge"), r.status);
    Api.setText(item, ".history-card__meta", period(r) + " · " + Api.eur(r.price_eur, true));
    Api.setText(item, ".history-card__id", "Prenájom " + r.code);
    return item;
  }
})();
