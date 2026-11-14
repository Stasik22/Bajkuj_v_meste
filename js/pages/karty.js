/* =========================================================
   Platobné karty – na mobile sa strieda zoznam kariet a formulár „Pridať kartu"
   (na desktope sú vedľa seba). Karta sa nikam neukladá.
   ========================================================= */
(function () {
  "use strict";

  var page = document.querySelector("[data-cards-page]");
  var form = document.querySelector("[data-card-form]");
  var mobile = window.matchMedia("(max-width: 1023px)");

  function show(view) {
    page.setAttribute("data-view", view);
    var heading = document.getElementById(view === "form" ? "ka-add-title" : "ka-list-title");
    heading.tabIndex = -1;
    heading.focus();
  }

  document.querySelector("[data-card-add]").addEventListener("click", function () {
    if (mobile.matches) {
      show("form");
    } else {
      form.querySelector("input").focus();
    }
  });

  document.querySelector("[data-card-cancel]").addEventListener("click", function () {
    form.reset();
    if (mobile.matches) {
      show("list");
    }
  });

  form.addEventListener("form-valid", function () {
    form.reset();
    if (mobile.matches) {
      show("list");
    }
  });

  /* šípka späť v hornej lište: z formulára na zoznam, inak na Platby */
  document.querySelector("[data-back-step]").addEventListener("click", function () {
    if (mobile.matches && page.getAttribute("data-view") === "form") {
      show("list");
    } else {
      window.location.href = "platby.html";
    }
  });
})();
