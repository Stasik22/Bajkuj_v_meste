/* =========================================================
   Registrácia záujmu – zvýraznenie zvoleného bicykla a obrazovka „Odoslané"
   (formulár sa nikam neodosiela)
   ========================================================= */
(function () {
  "use strict";

  var form = document.querySelector("[data-reg-form]");
  var bikeName = document.querySelector("[data-selected-bike]");
  var options = form.querySelectorAll('input[name="typ"]');

  options.forEach(function (input) {
    input.addEventListener("change", function () {
      options.forEach(function (o) {
        o.closest(".bike-option").classList.toggle("is-selected", o.checked);
      });
      bikeName.textContent = input.closest(".bike-option").querySelector(".bike-option__name").textContent + " bicykel";
    });
  });

  form.addEventListener("form-valid", function () {
    document.querySelector('[data-view="form"]').hidden = true;
    var done = document.querySelector('[data-view="success"]');
    done.hidden = false;
    window.scrollTo(0, 0);
    done.querySelector("[data-focus-target]").focus();
  });
})();
