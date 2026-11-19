/* =========================================================
   Môj profil – načíta údaje zo servera a uloží zmeny
   ========================================================= */
(function () {
  "use strict";

  var form = document.querySelector(".profile-form");
  var f = form.elements;
  var saved = null;

  function fill(user) {
    saved = user;
    f.firstName.value = user.first_name;
    f.lastName.value = user.last_name;
    f.email.value = user.email;
    f.phone.value = user.phone;
    f.birthDate.value = user.birth_date ? Api.date(user.birth_date) : "";
    f.residence.value = user.residence || "";
    f.street.value = user.street || "";
    f.postalCode.value = user.postal_code || "";
    f.city.value = user.city || "Trnava";
    Api.kv(form, "Prihlasovací e-mail", user.email);
  }

  Api.whenReady(
    Api.session.then(function (overview) {
      fill(overview.user);
    })
  );

  /* „Zrušiť" vráti uložené hodnoty, nie prázdny formulár */
  form.addEventListener("reset", function () {
    if (saved) {
      setTimeout(function () {
        fill(saved);
      });
    }
    Api.hideAlert(form);
  });

  Api.onValid(
    form,
    async function () {
      var user = await Api.patch("/me", {
        first_name: f.firstName.value.trim(),
        last_name: f.lastName.value.trim(),
        email: f.email.value.trim(),
        phone: f.phone.value.trim(),
        birth_date: Api.isoDate(f.birthDate.value),
        residence: f.residence.value,
        street: f.street.value.trim(),
        postal_code: f.postalCode.value.trim()
      }).catch(function (error) {
        if (error.status === 409) {
          error.fields = { email: error.message };
        }
        throw error;
      });
      fill(user);
      /* meno a e-mail v bočnom menu */
      document.querySelectorAll(".sidebar__user-name").forEach(function (el) {
        el.textContent = user.first_name + " " + user.last_name;
      });
      document.querySelectorAll(".sidebar__user-mail").forEach(function (el) {
        el.textContent = user.email;
      });
      document.querySelectorAll(".sidebar__user .avatar, .app-topbar .avatar").forEach(function (el) {
        el.textContent = Api.initials(user);
      });
      Api.alert(form, "Zmeny sme uložili.", { kind: "success" });
    },
    {
      fields: {
        first_name: "firstName",
        last_name: "lastName",
        birth_date: "birthDate",
        postal_code: "postalCode"
      }
    }
  );

  /* ---------- Zmena hesla (samostatný formulár pod profilom) ---------- */
  var passForm = document.querySelector("[data-password-form]");
  var passButton = document.querySelector(".profile-pass");

  passButton.addEventListener("click", function () {
    passForm.hidden = false;
    passForm.querySelector("h3").focus();
  });

  passForm.querySelector("[data-password-cancel]").addEventListener("click", function () {
    passForm.reset();
    Api.hideAlert(passForm);
    passForm.hidden = true;
    passButton.focus();
  });

  Api.onValid(
    passForm,
    async function () {
      await Api.post("/me/password", {
        current_password: passForm.elements.current.value,
        new_password: passForm.elements.newPassword.value
      });
      passForm.reset();
      Api.alert(passForm, "Heslo sme zmenili. Ostatné zariadenia sme odhlásili.", {
        kind: "success",
        before: passForm.querySelector(".field")
      });
    },
    { fields: { current_password: "current", new_password: "newPassword" } }
  );
})();
