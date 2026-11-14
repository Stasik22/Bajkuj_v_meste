/* =========================================================
   Prehľad účtu – prenájom, platby, údaje, žiadosti a posledné notifikácie
   ========================================================= */
(function () {
  "use strict";

  var main = document.querySelector("main");

  Api.whenReady(
    Api.session.then(async function (overview) {
      var user = overview.user;
      Api.setText(main, ".page-head__title", "Dobrý deň, " + user.first_name);

      fillRentalCard(overview.rental);
      fillPayments(overview);
      fillUser(user);

      var lists = await Promise.all([Api.get("/rentals"), Api.get("/me/notifications?limit=3")]);
      fillRequests(lists[0]);
      Api.renderList(
        main.querySelector(".notif-list"),
        lists[1],
        Api.fillNotification,
        "Zatiaľ nemáte žiadne notifikácie."
      );
    })
  );

  function fillRentalCard(rental) {
    var card = main.querySelector(".rental-card");
    var days = card.querySelector(".rental-card__days");
    var button = card.querySelector(".btn");
    var unlock = main.querySelector('.quick-actions a[href="odomknutie.html"]');

    if (!rental) {
      Api.badge(card.querySelector(".badge"), ["Bez prenájmu", "neutral"]);
      days.hidden = true;
      Api.setText(card, ".rental-card__meta", "Zatiaľ nemáte prenájom bajku.");
      setButton(button, "rezervacia.html", "Nový prenájom");
      unlock.hidden = true;
      return;
    }

    Api.rentalBadge(card.querySelector(".badge"), rental.status);
    if (rental.status === "pending_payment") {
      days.hidden = true;
      Api.setText(card, ".rental-card__meta", Api.TYPE_NAMES[rental.bike_type] + " · zaplaťte do " + Api.date(rental.payment_due));
      setButton(button, "platba.html?prenajom=" + rental.id, "Zaplatiť " + Api.eur(rental.price_eur));
      unlock.hidden = true;
      return;
    }
    Api.setText(card, ".rental-card__num", String(rental.days_left));
    Api.setText(card, ".rental-card__unit", rental.days_left === 1 ? "deň zostáva" : rental.days_left < 5 ? "dni zostávajú" : "dní zostáva");
    Api.setText(card, ".rental-card__meta", "Bajk č. " + rental.bike_number + " · do " + Api.date(rental.end_date));
  }

  /* zachová ikonu šípky v tlačidle, zmení len text a cieľ */
  function setButton(button, href, text) {
    button.href = href;
    button.firstChild.textContent = text;
  }

  function fillPayments(overview) {
    var card = main.querySelector('[aria-labelledby="dash-platby"]');
    var badge = card.querySelector(".badge");
    if (overview.unpaid_rentals) {
      Api.badge(badge, ["Nezaplatené", "warning"]);
    } else if (overview.last_payment) {
      Api.badge(badge, ["Zaplatené", "success"]);
    } else {
      Api.badge(badge, ["Bez platieb", "neutral"]);
    }
    Api.kv(card, "Posledná platba", overview.last_payment ? Api.date(overview.last_payment.paid_at) : "—");
  }

  function fillUser(user) {
    var card = main.querySelector('[aria-labelledby="dash-udaje"]');
    Api.kv(card, "Meno", user.first_name + " " + user.last_name);
    Api.kv(card, "E-mail", user.email);
    Api.kv(card, "Telefón", user.phone);
    var address = user.street ? user.street + ", " + (user.postal_code || "") + " " + user.city : "Doplňte v profile";
    Api.kv(card, "Adresa", address.trim());
  }

  function fillRequests(rentals) {
    Api.renderList(
      main.querySelector("#moje-ziadosti ul"),
      rentals,
      function (item, rental) {
        var link = item.querySelector(".request__link");
        link.textContent = "Prenájom " + rental.code;
        link.href = rental.status === "pending_payment" ? "platba.html?prenajom=" + rental.id : "moj-prenajom.html";
        if (["ended", "cancelled", "expired"].indexOf(rental.status) !== -1) {
          link.href = "prenajmy.html";
        }
        Api.setText(item, ".request__meta", Api.TYPE_NAMES[rental.bike_type] + " · odoslaná " + Api.date(rental.created_at));
        Api.rentalBadge(item.querySelector(".badge"), rental.status);
        return item;
      },
      "Zatiaľ nemáte žiadne žiadosti."
    );
  }
})();
