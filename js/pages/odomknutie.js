/* =========================================================
   Odomknutie bajku: číslo z rámu → kontrola, že je to bajk z vášho prenájmu
   → odomknutie na serveri (úspech / nenašiel sa / slabé pripojenie)
   ========================================================= */
(function () {
  "use strict";

  var main = document.querySelector("main");
  var numberForm = main.querySelector('[data-step="number"] form');
  var confirm = main.querySelector('[data-step="confirm"]');
  var unlocking = main.querySelector('[data-step="unlocking"]');
  var success = main.querySelector('[data-step="success"]');
  var notfound = main.querySelector('[data-step="notfound"]');
  var rental = null;
  var bike = null;

  Api.whenReady(
    Api.get("/rentals/current")
      .then(function (data) {
        rental = data;
      })
      .catch(function (error) {
        if (error.status !== 404) {
          throw error;
        }
        Api.alert(numberForm, "Odomknúť môžete len bajk z aktívneho a zaplateného prenájmu.", {
          kind: "warning",
          title: "Nemáte aktívny prenájom",
          link: { href: "prehlad.html", text: "Prejsť na prehľad" },
          focus: false
        });
        numberForm.querySelector('[type="submit"]').disabled = true;
      })
  );

  function showNotFound(text) {
    Api.setText(notfound, ".result__text", text);
    Steps.show("notfound");
  }

  Api.onValid(numberForm, async function () {
    var number = numberForm.elements.cislo.value;
    if (!rental) {
      return;
    }
    if (number !== rental.bike_number) {
      showNotFound("Bajk č. " + number + " nie je priradený k vášmu prenájmu. Váš bajk má číslo " + rental.bike_number + " – nájdete ho na štítku na ráme.");
      return;
    }
    bike = await Api.get("/bikes/" + number);
    Api.setText(confirm, ".bike-head__title", "Bajk č. " + bike.number);
    Api.badge(confirm.querySelector(".bike-head .badge"), rental.bike_locked ? ["Zamknutý", "neutral"] : ["Odomknutý", "success"]);
    Api.kv(confirm, "Typ", Api.TYPE_NAMES[bike.type]);
    confirm.querySelector(".bike-hero img").src = Api.bikePhoto(bike.type);
    Api.kv(confirm, "Stanovište", bike.station_name || "Mimo stanovišťa");
    Api.kv(confirm, "Vzdialenosť", "—");
    Steps.show("confirm");
  });

  /* „Odomknúť bajk" a „Skúsiť znova" pri slabom pripojení */
  var running = false;
  main.querySelectorAll('[data-action="unlock"]').forEach(function (button) {
    button.addEventListener("click", async function () {
      if (running || !bike) {
        return;
      }
      running = true;
      Api.setText(unlocking, ".result__title", "Odomykám bajk č. " + bike.number + "…");
      Steps.show("unlocking");
      try {
        /* animácia aspoň chvíľu, aby používateľ videl, čo sa deje */
        var results = await Promise.all([
          Api.post("/rentals/current/unlock", { bike_number: bike.number }),
          new Promise(function (resolve) {
            setTimeout(resolve, 900);
          })
        ]);
        rental = results[0];
        Api.setText(success, ".result__title", "Bajk č. " + bike.number + " je odomknutý");
        Api.kv(success, "Bajk", "č. " + bike.number + " · " + Api.TYPE_SHORT[bike.type]);
        Api.kv(success, "Odomknuté", Api.dateTime());
        Api.kv(success, "Stanovište", bike.station_name || "Mimo stanovišťa");
        Steps.show("success");
      } catch (error) {
        if (error.status === 401) {
          Api.redirectToLogin();
        } else if (error.status === 400 || error.status === 404) {
          showNotFound(error.message);
        } else {
          Steps.show("connection"); /* 503 zo zámku, výpadok siete */
        }
      } finally {
        running = false;
      }
    });
  });
})();
