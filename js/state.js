/* =========================================================
   Stav v prehliadači (localStorage) – len ukážkový príznak, nie skutočné prihlásenie.
   Pamätá si odoslanú žiadosť o bajk a to, že sa používateľ prihlásil,
   a podľa toho upraví tlačidlá „Registrovať záujem" a „Prihlásiť sa".
   ========================================================= */
(function () {
  "use strict";

  var REQUEST_KEY = "bajkuj.request";
  var LOGGED_IN_KEY = "bajkuj.loggedIn";

  /* ---------- Úložisko (môže byť zakázané, stránka musí fungovať aj bez neho) ---------- */

  function read(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      /* bez úložiska sa stav jednoducho nezapamätá */
    }
  }

  function remove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      /* bez úložiska nie je čo mazať */
    }
  }

  /* ---------- Úprava tlačidiel ---------- */

  /* Zmení text odkazu, ikona v ňom zostane */
  function setLabel(link, text) {
    var label = Array.prototype.find.call(link.childNodes, function (node) {
      return node.nodeType === Node.TEXT_NODE && node.textContent.trim();
    });
    if (label) {
      label.textContent = text;
    }
  }

  function apply() {
    if (read(REQUEST_KEY)) {
      document.querySelectorAll("[data-register-cta]").forEach(function (link) {
        link.setAttribute("href", Api.page("prehlad.html") + "#moje-ziadosti");
        setLabel(link, "Moja žiadosť");
      });
    }
    if (read(LOGGED_IN_KEY)) {
      document.querySelectorAll('.site-header a[href$="prihlasenie.html"]').forEach(function (link) {
        link.setAttribute("href", Api.page("prehlad.html"));
        setLabel(link, "Môj účet");
      });
    }
  }

  /* Až po ostatných skriptoch – detail bicykla si najprv nastaví svoje odkazy */
  document.addEventListener("DOMContentLoaded", function () {
    apply();

    /* Na skutočnom serveri platí jeho odpoveď: skončené prihlásenie zruší aj príznak */
    Api.session
      .then(function (status) {
        if (status.logged_in === false && !isLocalFile()) {
          remove(LOGGED_IN_KEY);
        }
      })
      .catch(function () {
        /* chybu pri načítaní rieši session.js */
      });
  });

  /* „Odhlásiť sa" v bočnom menu a v mobilnom menu „Viac" */
  document.addEventListener("click", function (event) {
    if (event.target.closest('.sidebar__logout, .more-sheet a[href$="prihlasenie.html"]')) {
      remove(LOGGED_IN_KEY);
    }
  });

  /* Stránka otvorená dvojklikom zo súboru – server vtedy nie je dostupný */
  function isLocalFile() {
    return window.location.protocol === "file:";
  }

  window.BajkujState = {
    isLocalFile: isLocalFile,
    apply: apply,
    saveRequest: function (bikeType) {
      write(REQUEST_KEY, JSON.stringify({ type: bikeType, date: new Date().toISOString() }));
    },
    saveLogin: function () {
      write(LOGGED_IN_KEY, "1");
    }
  };
})();
