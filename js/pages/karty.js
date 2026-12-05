/* =========================================================
   Platobné karty – zoznam uložených kariet, pridanie, predvolená, odstránenie.
   Na mobile sa strieda zoznam kariet a formulár „Pridať kartu"
   (na desktope sú vedľa seba).

   Na server ide len typ karty, posledné 4 číslice, platnosť a meno.
   Celé číslo karty ani CVC stránku nikdy neopustia (server by ich aj odmietol).
   ========================================================= */
(function () {
  "use strict";

  var page = document.querySelector("[data-cards-page]");
  var form = document.querySelector("[data-card-form]");
  var listSection = page.querySelector(".cards-page__list");
  var list = page.querySelector("[data-card-list]");
  var empty = listSection.querySelector(".empty-state--card");
  var template = list.firstElementChild.cloneNode(true);
  list.innerHTML = ""; /* ukážkový riadok z HTML sa nesmie ukázať ako skutočná karta */
  var mobile = window.matchMedia("(max-width: 1023px)");
  var f = form.elements;
  var holderName = "";
  /* z platby prichádza karty.html?next=/pages/platba.html?prenajom=… – po pridaní karty sa tam dá vrátiť */
  var backUrl = Api.nextUrl(null);

  var BRAND_NAMES = { visa: "Visa", mastercard: "Mastercard", maestro: "Maestro", amex: "American Express", other: "Karta" };

  /* ---------- Prepínanie zoznam / formulár (mobil) ---------- */

  function show(view) {
    page.setAttribute("data-view", view);
    var heading = document.getElementById(view === "form" ? "ka-add-title" : "ka-list-title");
    heading.tabIndex = -1;
    heading.focus();
  }

  document.querySelector("[data-card-add]").addEventListener("click", function () {
    Api.hideAlert(listSection);
    if (mobile.matches) {
      show("form");
    } else {
      f.cislo.focus();
    }
  });

  document.querySelector("[data-card-cancel]").addEventListener("click", function () {
    form.reset();
    if (mobile.matches) {
      show("list");
    }
  });

  /* šípka späť v hornej lište: z formulára na zoznam, inak späť na platbu (ak sme prišli z nej) alebo na Platby */
  document.querySelector("[data-back-step]").addEventListener("click", function () {
    if (mobile.matches && page.getAttribute("data-view") === "form") {
      show("list");
    } else {
      window.location.href = backUrl || "platby.html";
    }
  });

  /* ---------- Zoznam kariet ---------- */

  function expiryText(card) {
    return String(card.exp_month).padStart(2, "0") + "/" + String(card.exp_year).slice(-2);
  }

  function addBadge(row, kind, text) {
    var badge = document.createElement("span");
    badge.className = "badge badge--" + kind;
    badge.textContent = text;
    row.querySelector(".card-row__badges").appendChild(badge);
  }

  function fillRow(row, card) {
    var brand = BRAND_NAMES[card.brand] || BRAND_NAMES.other;
    row.setAttribute("data-card-id", card.id);

    var name = row.querySelector(".card-row__name");
    name.textContent = brand + " ";
    var dots = document.createElement("span");
    dots.setAttribute("aria-hidden", "true");
    dots.textContent = "•••• ";
    name.appendChild(dots);
    name.appendChild(document.createTextNode(card.last4));

    row.querySelector(".card-row__meta").textContent = "Platnosť " + expiryText(card);
    row.querySelector(".card-row__badges").innerHTML = "";
    if (card.is_default) {
      addBadge(row, "accent", "Predvolená");
    }
    if (card.is_expired) {
      addBadge(row, "danger", "Platnosť vypršala");
    }

    var more = row.querySelector("[data-card-more]");
    more.setAttribute("aria-label", "Možnosti karty " + brand + " končiacej na " + card.last4);
    more.setAttribute("aria-expanded", "false");
    row.querySelector(".card-row__actions").hidden = true;
    /* predvolenú kartu netreba nastavovať znova, kartu po platnosti nemá zmysel uprednostniť */
    row.querySelector("[data-card-default]").hidden = card.is_default || card.is_expired;
    row.querySelector("[data-card-delete]").setAttribute("data-label", brand + " •••• " + card.last4);
    return row;
  }

  function render(cards) {
    list.innerHTML = "";
    cards.forEach(function (card) {
      list.appendChild(fillRow(template.cloneNode(true), card));
    });
    list.hidden = !cards.length;
    empty.hidden = cards.length > 0;
  }

  function reload() {
    return Api.get("/me/cards").then(render);
  }

  Api.whenReady(
    Promise.all([Api.session, reload()]).then(function (results) {
      var user = results[0].user;
      holderName = user.first_name + " " + user.last_name;
      f.meno.value = holderName;
      updatePreview();
    })
  );

  /* ---------- Možnosti karty: predvolená, odstránenie ---------- */

  function closeMenus(except) {
    list.querySelectorAll("[data-card-more]").forEach(function (button) {
      if (button !== except) {
        button.setAttribute("aria-expanded", "false");
        button.closest(".card-row").querySelector(".card-row__actions").hidden = true;
      }
    });
  }

  async function cardAction(button, run, successText) {
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    Api.hideAlert(listSection);
    try {
      await run();
      await reload();
      Api.alert(listSection, successText, { kind: "success", before: list, focus: false });
      var heading = document.getElementById("ka-list-title");
      heading.tabIndex = -1;
      heading.focus();
    } catch (error) {
      if (error && error.status === 401) {
        Api.redirectToLogin();
        return;
      }
      Api.alert(listSection, (error && error.message) || "Skúste to znova.", {
        title: "Zmenu sa nepodarilo uložiť",
        before: list
      });
    } finally {
      button.disabled = false;
      button.removeAttribute("aria-busy");
    }
  }

  list.addEventListener("click", function (event) {
    var row = event.target.closest(".card-row");
    if (!row) {
      return;
    }
    var id = row.getAttribute("data-card-id");

    var more = event.target.closest("[data-card-more]");
    if (more) {
      var open = more.getAttribute("aria-expanded") !== "true";
      closeMenus(more);
      more.setAttribute("aria-expanded", String(open));
      var actions = row.querySelector(".card-row__actions");
      actions.hidden = !open;
      if (open) {
        var first = actions.querySelector("button:not([hidden])");
        if (first) {
          first.focus();
        }
      }
      return;
    }

    var makeDefault = event.target.closest("[data-card-default]");
    if (makeDefault) {
      cardAction(makeDefault, function () {
        return Api.post("/me/cards/" + id + "/default");
      }, "Karta je nastavená ako predvolená.");
      return;
    }

    var remove = event.target.closest("[data-card-delete]");
    if (remove) {
      var confirmLabel = window.BajkujI18n ? window.BajkujI18n.t("Naozaj odstrániť kartu") : "Naozaj odstrániť kartu";
      if (!window.confirm(confirmLabel + " " + remove.getAttribute("data-label") + "?")) {
        return;
      }
      cardAction(remove, function () {
        return Api.del("/me/cards/" + id);
      }, "Kartu sme odstránili.");
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") {
      return;
    }
    var open = list.querySelector('[data-card-more][aria-expanded="true"]');
    if (open) {
      closeMenus(null);
      open.focus();
    }
  });

  /* ---------- Pridanie karty ---------- */

  /* Typ karty podľa prvých číslic (rovnako to robí aj platobná brána) */
  function brandOf(digits) {
    if (/^4/.test(digits)) {
      return "visa";
    }
    if (/^(5[1-5]|2[2-7])/.test(digits)) {
      return "mastercard";
    }
    if (/^3[47]/.test(digits)) {
      return "amex";
    }
    if (/^(5[06-9]|6)/.test(digits)) {
      return "maestro";
    }
    return "other";
  }

  function digitsOf(text) {
    return text.replace(/\D/g, "");
  }

  function updatePreview() {
    var digits = digitsOf(f.cislo.value);
    var number = "•••• •••• •••• " + (digits.length >= 4 ? digits.slice(-4) : "••••");
    page.querySelector('[data-preview="number"]').textContent = number;
    page.querySelector('[data-preview="name"]').textContent = f.meno.value.trim() || "Meno na karte";
    page.querySelector('[data-preview="expiry"]').textContent = f.platnost.value || "MM/RR";
  }

  ["cislo", "meno", "platnost"].forEach(function (name) {
    f[name].addEventListener("input", updatePreview);
  });

  /* „Zrušiť" a po uložení: prázdne údaje karty, ale meno používateľa ostane predvyplnené */
  form.addEventListener("reset", function () {
    Api.hideAlert(form);
    setTimeout(function () {
      f.meno.value = holderName;
      updatePreview();
    });
  });

  Api.onValid(
    form,
    async function () {
      var digits = digitsOf(f.cislo.value);
      var expiry = f.platnost.value.split("/");
      await Api.post("/me/cards", {
        brand: brandOf(digits),
        last4: digits.slice(-4),
        exp_month: Number(expiry[0]),
        exp_year: 2000 + Number(expiry[1]),
        holder_name: f.meno.value.trim(),
        make_default: f.predvolena.checked
      });
      form.reset(); /* číslo karty a CVC hneď zmiznú aj z formulára */
      await reload();
      if (mobile.matches) {
        show("list");
      }
      Api.alert(listSection, "Kartu sme uložili.", {
        kind: "success",
        before: list,
        focus: !mobile.matches,
        link: backUrl ? { href: backUrl, text: "Späť na platbu" } : null
      });
    },
    {
      errorTitle: "Kartu sa nepodarilo uložiť",
      /* chyby zo servera ukážeme pri poli, ku ktorému patria */
      fields: { holder_name: "meno", last4: "cislo", brand: "cislo", exp_month: "platnost", exp_year: "platnost" }
    }
  );
})();
