/* =========================================================
   Mapa bajkov – filtre, vyhľadávanie, detail bajku a stanovišťa, legenda.
   Pracuje len s tým, čo je na stránke: značky a položky zoznamu majú
   data-bike / data-station s typom, stavom a vzdialenosťou.
   ========================================================= */
(function () {
  "use strict";

  var page = document.querySelector(".map-page");
  var form = document.querySelector(".map-filters");
  var search = document.querySelector("[data-search]");
  var chips = document.querySelectorAll(".map-chips .chip");
  var bikes = document.querySelectorAll("[data-bike]");
  var stations = document.querySelectorAll("[data-station]");
  var cluster = document.querySelector(".marker--cluster");
  var TYPES = ["mestsky", "juniorsky", "seniorsky"];
  var MARKER = "../assets/icons/map/marker-bike-";

  /* aktuálne filtre (predvolene všetko do 500 m) */
  var filters = read();

  function read() {
    var f = { typ: [], stav: [], vrstva: [], distance: +form.elements.vzdialenost.value };
    form.querySelectorAll("input:checked").forEach(function (input) {
      f[input.name].push(input.value);
    });
    return f;
  }

  function fillForm(f) {
    form.querySelectorAll("input").forEach(function (input) {
      input.checked = f[input.name].indexOf(input.value) !== -1;
    });
    form.elements.vzdialenost.value = String(f.distance);
  }

  function textOf(el) {
    return (el.getAttribute("aria-label") || el.textContent).toLowerCase();
  }

  function bikeVisible(el, f) {
    var query = search.value.trim().toLowerCase();
    return f.vrstva.indexOf("bikes") !== -1 &&
      f.typ.indexOf(el.getAttribute("data-type")) !== -1 &&
      f.stav.indexOf(el.getAttribute("data-status")) !== -1 &&
      +el.getAttribute("data-distance") <= f.distance &&
      textOf(el).indexOf(query) !== -1;
  }

  /* 1 bajk · 2–4 bajky · 0, 5+ bajkov */
  function bikesWord(n) {
    return n + (n === 1 ? " bajk" : n >= 2 && n <= 4 ? " bajky" : " bajkov");
  }

  function countBikes(f) {
    return Array.prototype.filter.call(document.querySelectorAll("li[data-bike]"), function (li) {
      return bikeVisible(li, f);
    }).length;
  }

  function showPanel(name) {
    document.querySelectorAll("[data-panel]").forEach(function (panel) {
      panel.hidden = panel.getAttribute("data-panel") !== name;
    });
    page.setAttribute("data-open-panel", name);
  }

  function focusPanel(name) {
    showPanel(name);
    var heading = document.querySelector('[data-panel="' + name + '"] h2');
    heading.tabIndex = -1;
    heading.focus();
  }

  function apply() {
    var query = search.value.trim().toLowerCase();
    bikes.forEach(function (el) {
      el.hidden = !bikeVisible(el, filters);
    });
    stations.forEach(function (el) {
      el.hidden = filters.vrstva.indexOf("stations") === -1 ||
        +el.getAttribute("data-distance") > filters.distance ||
        textOf(el).indexOf(query) === -1;
    });
    cluster.hidden = filters.vrstva.indexOf("bikes") === -1 || query !== "";
    var count = countBikes(filters);
    document.querySelectorAll("[data-count]").forEach(function (el) {
      el.textContent = count;
    });
    chips.forEach(function (chip) {
      var type = chip.getAttribute("data-type");
      var on = type === "all" ? filters.typ.length === TYPES.length : filters.typ.length === 1 && filters.typ[0] === type;
      chip.classList.toggle("is-active", on);
    });
    var listEmpty = filters.vrstva.indexOf("bikes") !== -1 ? count === 0 : !document.querySelector("li[data-station]:not([hidden])");
    showPanel(listEmpty ? "empty-filter" : "list");
  }

  /* ---------- Detail ---------- */
  function select(number) {
    document.querySelectorAll(".marker--bike").forEach(function (marker) {
      var on = marker.getAttribute("data-bike") === number;
      marker.classList.toggle("is-selected", on);
      marker.querySelector("img").src = MARKER + (on ? "selected" : marker.getAttribute("data-status")) + ".svg";
    });
  }

  function detail(key) {
    return document.querySelector('[data-detail="' + key + '"]');
  }

  function openBike(number) {
    var item = document.querySelector('li[data-bike="' + number + '"]');
    var badge = item.querySelector(".badge");
    detail("title").textContent = "Bajk č. " + number;
    detail("type").textContent = item.querySelector(".map-item__meta").textContent.split(" · ")[0] + " bicykel";
    detail("badge").className = badge.className;
    detail("badge").textContent = badge.textContent;
    detail("distance").textContent = item.getAttribute("data-distance") + " m";
    detail("unlock").hidden = item.getAttribute("data-status") !== "available";
    select(number);
    focusPanel("bike");
  }

  function openStation(el) {
    var counts = el.getAttribute("data-counts").split(" ");
    detail("sub").textContent = el.getAttribute("data-sub");
    document.querySelectorAll('[data-detail="count"]').forEach(function (dd, i) {
      dd.textContent = counts[i];
    });
    select(null);
    focusPanel("station");
  }

  document.addEventListener("click", function (ev) {
    var bike = ev.target.closest("[data-bike]");
    var station = ev.target.closest("[data-station]");
    if (bike) {
      openBike(bike.getAttribute("data-bike"));
    } else if (station) {
      openStation(station);
    } else if (ev.target.closest("[data-close-panel]")) {
      select(null);
      apply();
      var heading = document.getElementById("mapa-zoznam");
      heading.tabIndex = -1;
      heading.focus();
    } else if (ev.target.closest("[data-open-filters]")) {
      fillForm(filters);
      document.querySelector("[data-count-label]").textContent = bikesWord(countBikes(filters));
      focusPanel("filters");
    } else if (ev.target.closest("[data-clear-filters]")) {
      form.reset();
      search.value = "";
      filters = read();
      apply();
    } else if (ev.target.closest("[data-open-legend]")) {
      focusPanel("legend");
    } else if (ev.target.closest("[data-expand]")) {
      page.classList.add("is-expanded");
    }
  });

  /* ---------- Čipy typu, filtre, vyhľadávanie ---------- */
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var type = chip.getAttribute("data-type");
      filters.typ = type === "all" ? TYPES.slice() : [type];
      apply();
    });
  });

  form.addEventListener("change", function () {
    document.querySelector("[data-count-label]").textContent = bikesWord(countBikes(read()));
  });

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    filters = read();
    apply();
  });

  search.addEventListener("input", apply);
  search.form.addEventListener("submit", function (ev) {
    ev.preventDefault();
  });
})();
