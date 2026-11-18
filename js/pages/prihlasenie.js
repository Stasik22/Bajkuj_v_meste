/* =========================================================
   Prihlásenie – po úspechu späť na stránku, z ktorej používateľ prišiel (?next=),
   inak na Prehľad
   ========================================================= */
(function () {
  "use strict";

  var form = document.querySelector(".auth-card");

  Api.onValid(
    form,
    async function () {
      /* otvorené dvojklikom (file:) – bez servera stačí správne vyplnený formulár */
      if (!BajkujState.isLocalFile()) {
        await Api.post("/auth/login", {
          email: form.elements.email.value.trim(),
          password: form.elements.heslo.value,
          remember: form.elements.zapamatat.checked
        });
      }
      BajkujState.saveLogin();
      window.location.replace(Api.nextUrl("prehlad.html"));
    },
    { fields: { password: "heslo" }, errorTitle: "Prihlásenie sa nepodarilo", allowAnonymous: true }
  );

  /* Odkaz na registráciu si nesie ?next=, aby sa nový používateľ vrátil tam, kam chcel ísť */
  var next = Api.param("next");
  if (next) {
    document.querySelectorAll('a[href="registracia.html"]').forEach(function (link) {
      link.href = "registracia.html?next=" + encodeURIComponent(next);
    });
  }
})();
