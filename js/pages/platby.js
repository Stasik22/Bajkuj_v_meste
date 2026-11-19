/* =========================================================
   Platby – nezaplatené prenájmy (s tlačidlom Zaplatiť), história platieb
   a uložené platobné karty (spravujú sa na karty.html)
   ========================================================= */
(function () {
  "use strict";

  var main = document.querySelector("main");

  /* Karty sa načítajú zvlášť – ak by zlyhali, zoznam platieb sa aj tak ukáže */
  Api.whenReady(
    Api.get("/me/cards").then(function (cards) {
      Api.renderList(main.querySelector(".saved-cards"), cards, fillSavedCard, "Zatiaľ nemáte uloženú kartu.");
      Api.setText(main, "[data-cards-link-text]", cards.length ? "Spravovať karty" : "Pridať kartu");
    })
  );

  function fillSavedCard(li, card) {
    var name = li.querySelector(".saved-card__name");
    name.textContent = card.label.replace(/ •••• \d{4}$/, "") + " ";
    var dots = document.createElement("span");
    dots.setAttribute("aria-hidden", "true");
    dots.textContent = "•••• ";
    name.appendChild(dots);
    name.appendChild(document.createTextNode(card.last4));

    Api.setText(li, ".saved-card__meta",
      "Platnosť " + String(card.exp_month).padStart(2, "0") + "/" + String(card.exp_year).slice(-2));

    var badge = li.querySelector(".badge");
    if (card.is_expired) {
      Api.badge(badge, ["Platnosť vypršala", "danger"]);
    } else if (card.is_default) {
      Api.badge(badge, ["Predvolená", "accent"]);
    } else {
      badge.remove();
    }
    return li;
  }

  Api.whenReady(
    Promise.all([Api.get("/rentals"), Api.get("/me/payments")]).then(function (data) {
      var rentals = data[0];
      var payments = data[1].filter(function (p) {
        return p.status !== "failed";
      });
      var byId = {};
      rentals.forEach(function (r) {
        byId[r.id] = r;
      });

      /* riadky: najprv nezaplatené prenájmy (bez čakajúceho prevodu), potom platby */
      var waiting = {};
      payments.forEach(function (p) {
        if (p.status === "pending") {
          waiting[p.rental_id] = true;
        }
      });
      var unpaid = rentals.filter(function (r) {
        return r.status === "pending_payment" && !waiting[r.id];
      });
      var rows = unpaid
        .map(function (r) {
          return { rental: r, payment: null };
        })
        .concat(
          payments.map(function (p) {
            return { rental: byId[p.rental_id], payment: p };
          })
        );

      fillDue(unpaid[0]);
      Api.setText(main, ".page-head__lead", "Platby za prenájom a ich stav.");
      Api.renderList(main.querySelector(".pay-table tbody"), rows, fillRow, "Zatiaľ nemáte žiadne platby.");
      Api.renderList(main.querySelector(".pay-cards"), rows, fillCard, "Zatiaľ nemáte žiadne platby.");
    })
  );

  function fillDue(rental) {
    var box = main.querySelector(".pay-due");
    box.hidden = !rental;
    if (rental) {
      box.querySelector(".pay-due__btn").href = "platba.html?prenajom=" + rental.id;
    }
  }

  function title(rental) {
    return "Prenájom " + rental.code + " · " + Api.date(rental.start_date) + " – " + Api.date(rental.end_date);
  }

  function due(row) {
    return row.payment && row.payment.paid_at ? Api.date(row.payment.paid_at) : Api.date(row.rental.payment_due);
  }

  function setStatus(badge, row) {
    if (row.payment) {
      Api.paymentBadge(badge, row.payment.status);
    } else {
      Api.badge(badge, ["Nezaplatené", "warning"]);
    }
  }

  function payLink(link, row) {
    if (!link) {
      return null;
    }
    if (row.payment) {
      link.remove();
      return null;
    }
    link.href = "platba.html?prenajom=" + row.rental.id;
    link.setAttribute("aria-label", "Zaplatiť – " + title(row.rental));
    return link;
  }

  function fillRow(tr, row) {
    var cells = tr.children;
    Api.setText(cells[0], ".pay-table__title", title(row.rental));
    Api.setText(cells[0], ".pay-table__vs", "VS " + row.rental.variable_symbol);
    cells[1].textContent = Api.eur(row.rental.price_eur, true);
    cells[2].textContent = due(row);
    setStatus(cells[3].querySelector(".badge"), row);
    var link = cells[4].querySelector("a");
    if (!link && !row.payment) {
      cells[4].innerHTML = '<a class="btn btn--s">Zaplatiť</a>';
      link = cells[4].querySelector("a");
    }
    payLink(link, row);
    return tr;
  }

  function fillCard(li, row) {
    setStatus(li.querySelector(".badge"), row);
    Api.setText(li, ".pay-card__title", title(row.rental));
    Api.setText(li, ".pay-card__vs", "VS " + row.rental.variable_symbol);
    Api.setText(li, ".pay-card__amount", Api.eur(row.rental.price_eur, true));
    Api.setText(li, ".pay-card__due", (row.payment && row.payment.paid_at ? "Zaplatené " : "Splatnosť ") + due(row));
    var link = li.querySelector("a.btn");
    if (!link && !row.payment) {
      link = document.createElement("a");
      link.className = "btn btn--m btn--block";
      li.appendChild(link);
    }
    if (payLink(link, row)) {
      link.textContent = "Zaplatiť " + Api.eur(row.rental.price_eur);
    }
    return li;
  }
})();
