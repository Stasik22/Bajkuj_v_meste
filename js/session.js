/* =========================================================
   Prihlásenie naprieč stránkami. Správanie určuje <body data-auth="…">:

   required – stránka účtu: bez prihlásenia presmeruje na prihlasenie.html?next=…,
              doplní meno, e-mail, iniciály a počty v menu, odhlásenie
   guest    – prihlásenie/registrácia: prihláseného pošle rovno do účtu
   (nič)    – verejný web: prihlásenému zmení „Prihlásiť sa" na „Môj účet"
   ========================================================= */
(function () {
  "use strict";

  var body = document.body;
  var mode = body.getAttribute("data-auth");

  if (mode === "required") {
    Api.session = Api.get("/me/overview").catch(function (error) {
      if (error.status === 401) {
        Api.redirectToLogin();
        return new Promise(function () {}); /* stránka sa už nevykreslí */
      }
      throw error;
    });

    Api.session
      .then(function (overview) {
        fillChrome(overview);
        /* počkáme aj na údaje stránky, aby neprebliklo ukážkové meno či čísla */
        return Promise.allSettled(Api.pending);
      })
      .catch(function (error) {
        var main = document.querySelector("main");
        if (main) {
          Api.alert(main, error.message, { title: "Údaje sa nepodarilo načítať", focus: false });
        }
      })
      .finally(function () {
        body.classList.add("is-authed");
      });

    /* Tlačidlo Späť môže ukázať stránku z pamäte prehliadača so starými údajmi
       (napr. bajk ešte „odomknutý" alebo už po odhlásení) – vtedy ju načítame znova. */
    window.addEventListener("pageshow", function (event) {
      if (event.persisted) {
        window.location.reload();
      }
    });
  } else {
    Api.session = Api.get("/auth/status").catch(function () {
      return { logged_in: false };
    });
    Api.session.then(function (status) {
      if (!status.logged_in) {
        return;
      }
      if (mode === "guest") {
        window.location.replace(Api.nextUrl(Api.page("prehlad.html")));
      } else {
        showAccountLinks();
      }
    });
  }

  /* ---------- Odhlásenie ---------- */

  document.addEventListener("click", function (event) {
    var link = event.target.closest("[data-logout]");
    if (!link) {
      return;
    }
    event.preventDefault();
    Api.post("/auth/logout")
      .catch(function () {})
      .then(function () {
        window.location.replace(Api.page("prihlasenie.html"));
      });
  });

  /* ---------- Spoločné časti stránok účtu ---------- */

  function fillChrome(overview) {
    var user = overview.user;
    var fullName = user.first_name + " " + user.last_name;

    document.querySelectorAll(".sidebar__user-name").forEach(function (el) {
      el.textContent = fullName;
    });
    document.querySelectorAll(".sidebar__user-mail").forEach(function (el) {
      el.textContent = user.email;
    });
    document.querySelectorAll(".sidebar__user .avatar, .app-topbar .avatar").forEach(function (el) {
      el.textContent = Api.initials(user);
    });

    setCount('a[href="platby.html"] .count', overview.unpaid_rentals);
    setCount('a[href="notifikacie.html"] .count', overview.unread_notifications);

    /* odkazy „Odhlásiť sa" v bočnom menu a v mobilnom menu „Viac" */
    document
      .querySelectorAll('.sidebar__logout, .more-sheet a[href="prihlasenie.html"]')
      .forEach(function (link) {
        link.setAttribute("data-logout", "");
      });
  }

  function setCount(selector, value) {
    document.querySelectorAll(selector).forEach(function (el) {
      el.textContent = String(value);
      el.hidden = !value;
    });
  }

  function showAccountLinks() {
    document.querySelectorAll('a[href$="prihlasenie.html"]').forEach(function (link) {
      var loginLabel = window.BajkujI18n ? window.BajkujI18n.t("Prihlásiť sa") : "Prihlásiť sa";
      if (link.textContent.trim() !== loginLabel) {
        return;
      }
      link.setAttribute("href", Api.page("prehlad.html"));
      var label = Array.prototype.find.call(link.childNodes, function (node) {
        return node.nodeType === Node.TEXT_NODE && node.textContent.trim();
      });
      if (label) {
        label.textContent = window.BajkujI18n ? window.BajkujI18n.t("Môj účet") : "Môj účet";
      }
    });
  }
})();
