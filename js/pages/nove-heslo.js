/* =========================================================
   Nové heslo z odkazu v e-maile: nove-heslo.html?token=…
   Stavy: formulár, heslo zmenené, neplatný alebo vypršaný odkaz.
   ========================================================= */
(function () {
  "use strict";

  /* Token si zapamätáme a hneď ho odstránime z adresy (nezostane v histórii ani v záložkách) */
  var token = Api.param("token");
  history.replaceState(null, "", window.location.pathname);

  var form = document.querySelector('[data-view="form"]');

  /* Zobrazí jeden stav stránky; text = iná správa (napr. zo servera) */
  function showView(name, text) {
    document.querySelectorAll("[data-view]").forEach(function (view) {
      view.hidden = view.getAttribute("data-view") !== name;
    });
    var view = document.querySelector('[data-view="' + name + '"]');
    if (text) {
      view.querySelector("[data-view-text]").textContent = text;
    }
    view.querySelector("h1").focus();
  }

  if (!token) {
    showView("invalid");
    return;
  }

  Api.onValid(
    form,
    async function () {
      try {
        await Api.post("/auth/password/reset", { token: token, password: form.elements.heslo.value });
      } catch (error) {
        if (error.status === 400) {
          showView("invalid", error.message); /* odkaz vypršal alebo už bol použitý */
          return;
        }
        throw error; /* napr. slabé heslo – chyba sa ukáže pod poľom */
      }
      BajkujState.saveLogin(); /* server používateľa rovno prihlásil */
      showView("success");
    },
    { fields: { password: "heslo" }, allowAnonymous: true }
  );
})();
