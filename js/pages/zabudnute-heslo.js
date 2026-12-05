/* =========================================================
   Zabudnuté heslo – server pošle na e-mail odkaz na nové heslo (nove-heslo.html)
   ========================================================= */
(function () {
  "use strict";

  var form = document.querySelector(".auth-card");

  Api.onValid(
    form,
    async function () {
      var result = await Api.post("/auth/password/forgot", { email: form.elements.email.value.trim() });
      form.reset();
      /* správa je rovnaká, či účet existuje alebo nie – nedá sa tak zistiť, kto má účet */
      Api.alert(form, result.detail, { kind: "success", title: "Skontrolujte e-mail", before: form.querySelector(".field") });
    },
    { allowAnonymous: true }
  );
})();
