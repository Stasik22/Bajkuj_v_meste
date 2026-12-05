/* =========================================================
   Spojenie so serverom (backend/) – spoločné pre všetky stránky.

   Api.get / post / patch(path, body)   → Promise s dátami, pri chybe ApiError
   Api.del(path)                        → to isté pre DELETE; 204 bez obsahu → null
   Api.onValid(form, handler, options)  → po úspešnej validácii (js/validation.js)
                                          zavolá server; chyby ukáže pod poľami
   Api.session                          → Promise s údajmi prihláseného (js/session.js)
   Api.page("prehlad.html")             → správna cesta k stránke z index.html aj z pages/
   ========================================================= */
(function () {
  "use strict";

  var IN_PAGES = window.location.pathname.indexOf("/pages/") !== -1;
  var ROOT = IN_PAGES ? "../" : "";

  var TYPE_NAMES = { mestsky: "Mestský bicykel", juniorsky: "Juniorský bicykel", seniorsky: "Seniorský bicykel" };
  var TYPE_SHORT = { mestsky: "Mestský", juniorsky: "Juniorský", seniorsky: "Seniorský" };
  var RENTAL_STATUS = {
    pending_payment: ["Čaká na platbu", "warning"],
    active: ["Aktívny prenájom", "info"],
    end_requested: ["Žiadosť o ukončenie", "warning"],
    ended: ["Ukončený", "neutral"],
    cancelled: ["Zrušený", "neutral"],
    expired: ["Vypršal", "neutral"]
  };
  var PAYMENT_STATUS = {
    pending: ["Čaká na pripísanie", "warning"],
    paid: ["Zaplatené", "success"],
    failed: ["Zrušená", "neutral"],
    refunded: ["Vrátené", "neutral"]
  };

  /* ---------- Požiadavky ---------- */

  function ApiError(status, message, fields) {
    this.name = "ApiError";
    this.status = status;
    this.message = message;
    this.fields = fields || {};
  }
  ApiError.prototype = Object.create(Error.prototype);

  async function request(method, path, body) {
    var options = { method: method, credentials: "same-origin", headers: { Accept: "application/json" } };
    if (body !== undefined) {
      options.headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }
    var response;
    try {
      response = await fetch("/api" + path, options);
    } catch (e) {
      throw new ApiError(0, "Nepodarilo sa spojiť so serverom. Skontrolujte pripojenie na internet.");
    }
    if (response.status === 204) {
      return null;
    }
    var data = null;
    try {
      data = await response.json();
    } catch (e) {
      /* odpoveď bez JSON (napr. výpadok proxy) */
    }
    if (!response.ok) {
      throw new ApiError(
        response.status,
        (data && data.detail) || "Niečo sa pokazilo. Skúste to o chvíľu znova.",
        data && data.fields
      );
    }
    return data;
  }

  /* ---------- Navigácia ---------- */

  function page(name) {
    return (IN_PAGES ? "" : "pages/") + name;
  }

  /* Kam sa vrátiť po prihlásení – len adresa na našom webe (ochrana pred presmerovaním na cudzí web) */
  function nextUrl(fallback) {
    var next = new URLSearchParams(window.location.search).get("next");
    if (next && next.charAt(0) === "/" && next.charAt(1) !== "/" && next.indexOf("\\") === -1) {
      return next;
    }
    return fallback;
  }

  function redirectToLogin() {
    var here = window.location.pathname + window.location.search + window.location.hash;
    window.location.replace(page("prihlasenie.html") + "?next=" + encodeURIComponent(here));
  }

  function param(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  /* ---------- Formátovanie ---------- */

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  /* „2026-11-12" alebo ISO čas → „12. 11. 2026" */
  function date(value) {
    if (!value) {
      return "—";
    }
    var d = value.length === 10 ? new Date(value + "T00:00:00") : new Date(value);
    return pad(d.getDate()) + ". " + pad(d.getMonth() + 1) + ". " + d.getFullYear();
  }

  function time(value) {
    var d = value ? new Date(value) : new Date();
    return pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function dateTime(value) {
    var d = value ? new Date(value) : new Date();
    return date(d.toISOString()) + ", " + time(d.toISOString());
  }

  /* „12. 11. 2026" (formát vo formulároch) → „2026-11-12" pre server */
  function isoDate(text) {
    var parts = String(text).split(".").map(function (p) {
      return p.trim();
    });
    if (parts.length !== 3) {
      return text;
    }
    return parts[2] + "-" + pad(parts[1]) + "-" + pad(parts[0]);
  }

  function addDays(isoText, days) {
    var d = new Date(isoText + "T00:00:00");
    d.setDate(d.getDate() + days);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function todayIso() {
    var d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  /* „pred 5 min", „pred 2 h", inak dátum */
  function ago(value) {
    var minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000);
    if (minutes < 1) {
      return "práve teraz";
    }
    if (minutes < 60) {
      return "pred " + minutes + " min";
    }
    if (minutes < 24 * 60) {
      return "pred " + Math.round(minutes / 60) + " h";
    }
    return date(value);
  }

  /* 30 → „30 €", 30.5 → „30,50 €"; exact = vždy s centami */
  function eur(amount, exact) {
    var text = exact || amount % 1 !== 0 ? amount.toFixed(2).replace(".", ",") : String(amount);
    return text + " €";
  }

  function initials(user) {
    return ((user.first_name || "").charAt(0) + (user.last_name || "").charAt(0)).toUpperCase();
  }

  /* ---------- DOM ---------- */

  function setText(root, selector, value) {
    var el = typeof selector === "string" ? root.querySelector(selector) : selector;
    if (el) {
      el.textContent = value;
      el.classList.remove("is-placeholder");
    }
    return el;
  }

  /* Hodnota v zozname kľúč–hodnota podľa textu kľúča: kv(sekcia, "Začiatok", "12. 11. 2026") */
  function kv(root, key, value) {
    var displayKey = window.BajkujI18n ? window.BajkujI18n.t(key) : key;
    root.querySelectorAll(".kv__row").forEach(function (row) {
      var keyEl = row.querySelector(".kv__key");
      if (keyEl && keyEl.textContent.trim() === displayKey) {
        setText(row, ".kv__value", value);
      }
    });
  }

  function badge(el, pair) {
    if (!el || !pair) {
      return;
    }
    el.className = "badge badge--" + pair[1];
    el.textContent = pair[0];
  }

  function rentalBadge(el, status) {
    badge(el, RENTAL_STATUS[status]);
  }

  function paymentBadge(el, status) {
    badge(el, PAYMENT_STATUS[status]);
  }

  /* Fotka podľa typu bicykla (malé náhľady v účte, mapa, odomknutie) */
  var BIKE_PHOTOS = { mestsky: "bike-city.jpg", juniorsky: "bike-junior-yellow.jpg", seniorsky: "bike-senior-red.jpg" };

  function bikePhoto(type) {
    return ROOT + "assets/photos/" + (BIKE_PHOTOS[type] || BIKE_PHOTOS.mestsky);
  }

  function icon(name) {
    return ROOT + "assets/icons/" + name;
  }

  /* Červené/zelené hlásenie nad formulárom alebo v sekcii */
  function alertBox(container, message, options) {
    options = options || {};
    var kind = options.kind || "danger";
    var box = container.querySelector("[data-api-alert]");
    if (!box) {
      box = document.createElement("div");
      box.setAttribute("data-api-alert", "");
      box.tabIndex = -1;
      box.innerHTML =
        '<span class="alert__icon"><img class="icon" alt=""></span>' +
        '<div class="alert__body"><p class="alert__title"></p><p class="alert__text"></p></div>';
      var anchor = options.before || container.firstElementChild;
      container.insertBefore(box, anchor);
    }
    var icons = { danger: "error-red.svg", success: "check-green.svg", warning: "warning-orange.svg", info: "info-blue.svg" };
    box.className = "alert" + (kind === "info" ? "" : " alert--" + kind);
    box.setAttribute("role", kind === "danger" ? "alert" : "status");
    box.querySelector(".alert__icon img").src = icon(icons[kind]);
    var title = box.querySelector(".alert__title");
    title.textContent = options.title || "";
    title.hidden = !options.title;
    var text = box.querySelector(".alert__text");
    text.textContent = message;
    if (options.link) {
      var a = document.createElement("a");
      a.className = "link";
      a.href = options.link.href;
      a.textContent = " " + options.link.text;
      text.appendChild(a);
    }
    box.hidden = false;
    if (options.focus !== false) {
      box.focus();
    }
    return box;
  }

  function hideAlert(container) {
    var box = container.querySelector("[data-api-alert]");
    if (box) {
      box.hidden = true;
    }
  }

  /* Chyba pod konkrétnym poľom (rovnaké značky ako js/validation.js) */
  function fieldError(form, name, message) {
    var field = form.elements[name];
    if (field && !field.tagName && field.length) {
      field = field[0]; /* skupina prepínačov */
    }
    if (!field || !field.id) {
      return false;
    }
    var wrapper = field.closest(".field, .check");
    if (wrapper) {
      wrapper.classList.add("has-error");
    }
    var error = document.getElementById(field.id + "-error");
    if (!error) {
      return false;
    }
    error.querySelector("[data-error-text]").textContent = message;
    error.hidden = false;
    return field;
  }

  /* Po validácii odošle formulár na server. handler(form) vráti Promise.
     options.fields = { meno_na_serveri: "name-vo-formulari" } – kam patria chyby polí
     options.alertBefore = prvok, pred ktorý sa vloží hlásenie (inak začiatok formulára) */
  function onValid(form, handler, options) {
    options = options || {};
    var busy = false;
    form.addEventListener("form-valid", async function () {
      if (busy) {
        return; /* dvojklik neodošle formulár dvakrát */
      }
      busy = true;
      var button = form.querySelector('[type="submit"]');
      if (button) {
        button.disabled = true;
        button.setAttribute("aria-busy", "true");
      }
      hideAlert(form);
      try {
        await handler(form);
      } catch (error) {
        handleError(form, error, options);
      } finally {
        busy = false;
        if (button) {
          button.disabled = false;
          button.removeAttribute("aria-busy");
        }
      }
    });
  }

  function handleError(form, error, options) {
    if (!(error instanceof ApiError)) {
      console.error(error);
      error = new ApiError(0, "Niečo sa pokazilo. Skúste to znova.");
    }
    if (error.status === 401 && !options.allowAnonymous) {
      redirectToLogin();
      return;
    }
    var map = options.fields || {};
    var first = null;
    var leftover = [];
    Object.keys(error.fields).forEach(function (name) {
      var field = fieldError(form, map[name] || name, error.fields[name]);
      if (field) {
        first = first || field;
      } else {
        leftover.push(error.fields[name]);
      }
    });
    if (first && !leftover.length) {
      first.focus();
      return;
    }
    var text = leftover.length ? leftover.join(" ") : error.message;
    alertBox(form, text, { title: options.errorTitle, before: options.alertBefore });
  }

  /* ---------- Notifikácie (prehlad.html, notifikacie.html) ---------- */

  var NOTIF_ICONS = {
    payments: "pay-euro-orange.svg",
    documents: "document-orange.svg",
    requests: "check-orange.svg"
  };

  function fillNotification(item, n) {
    item.classList.toggle("notif--unread", !n.is_read);
    item.setAttribute("data-category", n.category);
    item.setAttribute("data-id", n.id);
    var iconName = NOTIF_ICONS[n.category];
    if (!iconName) {
      iconName = n.title.indexOf("odomknut") !== -1 ? "unlock-orange.svg" : "lock-orange.svg";
    }
    item.querySelector(".notif__icon img").src = icon(iconName);
    setText(item, ".notif__title", n.title);
    setText(item, ".notif__desc", n.body);
    setText(item, ".notif__time", ago(n.created_at));
    return item;
  }

  /* Nahradí ukážkové položky zoznamu skutočnými (šablóna = prvá položka v HTML) */
  function renderList(list, items, fill, emptyText) {
    var template = list.firstElementChild && list.firstElementChild.cloneNode(true);
    list.innerHTML = "";
    if (!items.length) {
      if (emptyText) {
        var li = document.createElement(list.tagName === "TBODY" ? "tr" : "li");
        if (list.tagName === "TBODY") {
          li.innerHTML = '<td class="list-empty" colspan="9"></td>';
          li.firstChild.textContent = emptyText;
        } else {
          li.className = "list-empty";
          li.textContent = emptyText;
        }
        list.appendChild(li);
      }
      return;
    }
    items.forEach(function (data) {
      list.appendChild(fill(template.cloneNode(true), data));
    });
  }

  window.Api = {
    Error: ApiError,
    get: function (path) {
      return request("GET", path);
    },
    post: function (path, body) {
      return request("POST", path, body);
    },
    patch: function (path, body) {
      return request("PATCH", path, body);
    },
    del: function (path) {
      return request("DELETE", path);
    },
    session: null,
    pending: [],
    /* Načítanie údajov stránky: session.js počká, kým skončí (žiadne preblikutie
       ukážkových údajov), a ak zlyhá, používateľ uvidí hlásenie namiesto ticha. */
    whenReady: function (promise) {
      var handled = promise.catch(function (error) {
        if (error && error.status === 401) {
          return; /* session.js už presmerováva na prihlásenie */
        }
        console.error(error);
        var main = document.querySelector("main");
        if (main) {
          alertBox(main, (error && error.message) || "Skúste stránku načítať znova.", {
            title: "Údaje sa nepodarilo načítať",
            focus: false
          });
        }
      });
      this.pending.push(handled);
      return handled;
    },
    page: page,
    param: param,
    nextUrl: nextUrl,
    redirectToLogin: redirectToLogin,
    date: date,
    time: time,
    dateTime: dateTime,
    isoDate: isoDate,
    addDays: addDays,
    todayIso: todayIso,
    ago: ago,
    eur: eur,
    initials: initials,
    setText: setText,
    kv: kv,
    badge: badge,
    rentalBadge: rentalBadge,
    paymentBadge: paymentBadge,
    icon: icon,
    bikePhoto: bikePhoto,
    alert: alertBox,
    hideAlert: hideAlert,
    onValid: onValid,
    handleError: handleError,
    fillNotification: fillNotification,
    renderList: renderList,
    TYPE_NAMES: TYPE_NAMES,
    TYPE_SHORT: TYPE_SHORT
  };
})();
