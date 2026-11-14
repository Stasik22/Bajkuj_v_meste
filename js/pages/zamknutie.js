/* =========================================================
   Zamknutie bajku – kontrolný zoznam parkovania → zamknutie na serveri
   ========================================================= */
(function () {
  "use strict";

  var main = document.querySelector("main");
  var form = main.querySelector('[data-step="confirm"] form');
  var success = main.querySelector('[data-step="success"]');
  var failed = main.querySelector('[data-step="failed"]');
  var rental = null;

  Api.whenReady(
    Api.get("/rentals/current")
      .then(function (data) {
        rental = data;
        Api.setText(form, ".flow-title", "Zamknutie bajku č. " + rental.bike_number);
        if (rental.bike_locked) {
          Api.alert(form, "Bajk č. " + rental.bike_number + " je už zamknutý.", {
            kind: "info",
            focus: false,
            link: { href: "moj-prenajom.html", text: "Späť na prenájom" }
          });
        }
      })
      .catch(function (error) {
        if (error.status !== 404) {
          throw error;
        }
        Api.alert(form, "Zamknúť môžete len bajk z aktívneho prenájmu.", {
          kind: "warning",
          title: "Nemáte aktívny prenájom",
          link: { href: "prehlad.html", text: "Prejsť na prehľad" },
          focus: false
        });
        form.querySelector('[type="submit"]').disabled = true;
      })
  );

  Api.onValid(form, async function () {
    if (!rental) {
      return;
    }
    try {
      rental = await Api.post("/rentals/current/lock", {
        on_stand: form.elements.stojan.checked,
        not_blocking_sidewalk: form.elements.chodnik.checked,
        shackle_closed: form.elements.strmen.checked
      });
    } catch (error) {
      if (error.status === 0 || error.status === 503) {
        Steps.show("connection");
        return;
      }
      if (error.status >= 500) {
        Api.setText(failed, ".result__text", error.message);
        Steps.show("failed");
        return;
      }
      throw error;
    }
    Api.kv(success, "Zamknuté", Api.dateTime());
    Steps.show("success");
  }, { fields: { on_stand: "stojan", not_blocking_sidewalk: "chodnik", shackle_closed: "strmen" } });

  /* „Skúsiť znova" pri zlyhaní alebo slabom pripojení */
  main.querySelectorAll('[data-action="lock"]').forEach(function (button) {
    button.addEventListener("click", function () {
      form.requestSubmit();
    });
  });
})();
