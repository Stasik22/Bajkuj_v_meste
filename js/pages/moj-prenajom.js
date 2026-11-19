/* =========================================================
   Môj prenájom – detail aktívneho prenájmu, odomknúť/zamknúť, žiadosť o ukončenie.
   Bez aktívneho prenájmu: nezaplatený → platba, inak → Moje prenájmy.
   ========================================================= */
(function () {
  "use strict";

  var main = document.querySelector("main");
  var detail = main.querySelector('[data-step="detail"]');
  var endForm = main.querySelector('[data-step="end"] form');
  var RING = 251.3; /* obvod kruhu v SVG */

  Api.whenReady(load());

  async function load() {
    var rental = await Api.get("/rentals/current").catch(function (error) {
      if (error.status === 404) {
        return null;
      }
      throw error;
    });
    if (!rental) {
      var overview = await Api.session;
      var pending = overview.rental && overview.rental.status === "pending_payment";
      window.location.replace(pending ? "platba.html?prenajom=" + overview.rental.id : "prenajmy.html");
      return new Promise(function () {}); /* odchádzame zo stránky */
    }
    fill(rental);
  }

  function fill(rental) {
    var hero = detail.querySelector(".rental-hero");
    Api.rentalBadge(hero.querySelector(".badge"), rental.status);
    Api.setText(hero, ".rental-hero__num", String(rental.days_left));
    hero.querySelector(".ring__value").setAttribute(
      "stroke-dasharray",
      (RING * Math.min(rental.days_left, 365)) / 365 + " " + RING
    );
    Api.setText(hero, ".rental-hero__meta", "Prenájom platí do " + Api.date(rental.end_date) + ".");

    var bike = detail.querySelector(".bike-summary");
    Api.setText(bike, ".bike-summary__title", "Bajk č. " + rental.bike_number);
    Api.setText(bike, ".bike-summary__sub", Api.TYPE_NAMES[rental.bike_type]);
    bike.querySelector(".photo-slot").src = Api.bikePhoto(rental.bike_type);
    Api.badge(bike.querySelector(".badge"), rental.bike_locked ? ["Zamknutý", "neutral"] : ["Odomknutý", "success"]);

    Api.kv(detail, "Začiatok", Api.date(rental.start_date));
    /* čas prevzatia bajku (prvé odomknutie) – riadok sa zobrazí, len keď ho server pozná */
    detail.querySelector("[data-handover]").hidden = !rental.handed_over_at;
    if (rental.handed_over_at) {
      Api.kv(detail, "Prevzatý", Api.dateTime(rental.handed_over_at));
    }
    Api.kv(detail, "Koniec", Api.date(rental.end_date));
    Api.kv(detail, "Nájomné", Api.eur(rental.price_eur) + " / 365 dní");
    Api.kv(detail, "Platba", "Zaplatené");

    setLockButtons(rental.bike_locked);

    var endButton = detail.querySelector('[data-go="end"]');
    endButton.hidden = rental.status === "end_requested";
    if (rental.status === "end_requested") {
      Api.alert(detail, "O ukončenie ste požiadali. Ozveme sa vám a dohodneme vrátenie bajku.", {
        kind: "info",
        title: "Žiadosť o ukončenie",
        focus: false,
        before: detail.querySelector(".flow-actions")
      });
    }
  }

  /* Zamknutý bajk: „Odomknúť" je odkaz, „Zamknúť" nedostupné – a naopak */
  function setLockButtons(locked) {
    var pair = detail.querySelector(".btn-pair");
    pair.innerHTML = locked
      ? '<a class="btn" href="odomknutie.html"><img class="icon" src="../assets/icons/unlock.svg" alt="">Odomknúť</a>' +
        '<button class="btn" type="button" disabled><img class="icon" src="../assets/icons/lock-gray-lighter.svg" alt="">Zamknúť</button>'
      : '<button class="btn" type="button" disabled><img class="icon" src="../assets/icons/unlock.svg" alt="">Odomknúť</button>' +
        '<a class="btn" href="zamknutie.html"><img class="icon" src="../assets/icons/lock.svg" alt="">Zamknúť</a>';
  }

  Api.onValid(endForm, async function () {
    var rental = await Api.post("/rentals/current/end-request", { reason: endForm.elements.dovod.value });
    endForm.reset();
    fill(rental);
    Steps.show("detail", false);
  }, { fields: { reason: "dovod" } });
})();
