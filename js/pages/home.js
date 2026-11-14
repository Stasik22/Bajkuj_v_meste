/* =========================================================
   Domov – akordeón častých otázok a indikátor posunu kariet (mobil)
   ========================================================= */
(function () {
  "use strict";

  var mobile = window.matchMedia("(max-width: 767px)");

  /* ---------- Časté otázky (akordeón) ---------- */
  var items = Array.prototype.slice.call(document.querySelectorAll("[data-accordion] .faq-item"));

  function setOpen(item, open) {
    var btn = item.querySelector(".faq-item__btn");
    var panel = document.getElementById(btn.getAttribute("aria-controls"));
    btn.classList.toggle("is-open", open);
    panel.hidden = !open;
  }

  /* Predvolene otvorená otázka sa v návrhu líši: desktop 1. otázka, mobil 3. otázka */
  items.forEach(function (item) {
    var attr = mobile.matches ? "data-open-mobile" : "data-open-desktop";
    setOpen(item, item.hasAttribute(attr));
    item.querySelector(".faq-item__btn").addEventListener("click", function () {
      var isOpen = this.classList.contains("is-open");
      setOpen(item, !isOpen);
    });
  });

  /* ---------- Indikátor posunu kariet (mobil) ---------- */
  document.querySelectorAll("[data-carousel]").forEach(function (row) {
    var dots = row.parentElement.querySelector("[data-carousel-dots]");
    if (!dots) {
      return;
    }
    var dotEls = dots.querySelectorAll(".dots__dot");
    var ticking = false;
    row.addEventListener(
      "scroll",
      function () {
        if (ticking) {
          return;
        }
        ticking = true;
        window.requestAnimationFrame(function () {
          var cards = row.children;
          var max = row.scrollWidth - row.clientWidth;
          var index = max <= 0 ? 0 : Math.round((row.scrollLeft / max) * (cards.length - 1));
          dotEls.forEach(function (d, i) {
            d.classList.toggle("is-active", i === index);
          });
          ticking = false;
        });
      },
      { passive: true }
    );
  });

  /* ---------- Kontaktný formulár ---------- */
  var contact = document.querySelector(".contact-form");
  if (contact) {
    Api.onValid(
      contact,
      async function () {
        var f = contact.elements;
        var result = await Api.post("/contact", {
          name: f.meno.value.trim() || null,
          email: f.email.value.trim(),
          message: f.sprava.value.trim(),
          consent: f.suhlas.checked
        });
        contact.reset();
        Api.alert(contact, result.detail, { kind: "success", title: "Ďakujeme" });
      },
      { fields: { name: "meno", message: "sprava", consent: "suhlas" }, allowAnonymous: true }
    );
  }
})();
