/* =========================================================
   Mapa bajkov – filtre, vyhľadávanie, detail bajku a stanovišťa, legenda.
   Stanovištia a bajky načíta zo servera (/api/stations, /api/bikes) a vytvorí
   z nich položky zoznamu a značky na mape s data-bike / data-station.
   ========================================================= */
(function () {
  "use strict";

  var page = document.querySelector(".map-page");
  var form = document.querySelector(".map-filters");
  var search = document.querySelector("[data-search]");
  var chips = document.querySelectorAll(".map-chips .chip");
  var list = document.querySelector(".map-list");
  var canvas = document.querySelector(".map-canvas");
  var bikes = [];
  var stations = [];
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
      withinDistance(el, f) &&
      textOf(el).indexOf(query) !== -1;
  }

  /* Vzdialenosť z data-distance; chýba, ak server nepoznal polohu (distance_m = null) */
  function distanceOf(el) {
    var value = el.getAttribute("data-distance");
    if (value === null || value === "") {
      return null;
    }
    var meters = Number(value);
    return isFinite(meters) ? meters : null;
  }

  /* Filter „Vzdialenosť" platí len pri položkách, ktorým poznáme vzdialenosť */
  function withinDistance(el, f) {
    var meters = distanceOf(el);
    return meters === null || meters <= f.distance;
  }

  /* do 999 m v metroch, od 1000 m v kilometroch s desatinnou čiarkou (1,2 km); bez údaja prázdny text */
  function formatDistance(meters) {
    if (typeof meters !== "number" || !isFinite(meters) || meters < 0) {
      return "";
    }
    var rounded = Math.round(meters);
    return rounded < 1000 ? rounded + " m" : (rounded / 1000).toFixed(1).replace(".", ",") + " km";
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
        !withinDistance(el, filters) ||
        textOf(el).indexOf(query) === -1;
    });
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

  /* ---------- Dáta zo servera ---------- */

  /* Stred mapy = vaša poloha (ikona v strede plátna). Bez GPS je to centrum Trnavy. */
  var CENTER = { lat: 48.3775, lng: 17.588 };
  var center = CENTER; /* po zistení polohy (tlačidlo „Moja poloha") sa stred mapy presunie na používateľa */
  var CANVAS = { width: 1200, height: 1000 };
  /* Mierka: na počítači 1 px = 1 m, na užšej mape (mobil) sú značky bližšie k stredu */
  var PX_PER_M = window.matchMedia("(max-width: 1023px)").matches ? 0.6 : 1;
  var M_PER_DEG = 111320; /* 1° zemepisnej šírky ≈ 111 km; dĺžky menej, preto cos(šírky) */
  var STATUS = { available: ["Dostupný", "success"], rented: ["Prenajatý", "info"], unavailable: ["Nedostupný", "neutral"] };

  /* Prvé položky v HTML sú šablóny pre údaje zo servera */
  var templates = {
    stationItem: list.querySelector("li[data-station]").cloneNode(true),
    bikeItem: list.querySelector("li[data-bike]").cloneNode(true),
    stationMarker: canvas.querySelector(".marker--station").cloneNode(true),
    bikeMarker: canvas.querySelector(".marker--bike").cloneNode(true)
  };

  /* Zemepisná poloha → pixely na plátne; hrot značky je v strede jej spodného okraja */
  function place(marker, lat, lng, width, height) {
    var x = CANVAS.width / 2 + (lng - center.lng) * M_PER_DEG * Math.cos((center.lat * Math.PI) / 180) * PX_PER_M;
    var y = CANVAS.height / 2 - (lat - center.lat) * M_PER_DEG * PX_PER_M;
    marker.style.left = Math.round(x - width / 2) + "px";
    marker.style.top = Math.round(y - height) + "px";
  }

  /* 1 dostupný bajk · 2–4 dostupné bajky · 0, 5+ dostupných bajkov */
  function availableText(n) {
    return n + (n === 1 ? " dostupný bajk" : n >= 2 && n <= 4 ? " dostupné bajky" : " dostupných bajkov");
  }

  /* Rovnaké údaje dostane položka zoznamu aj značka na mape */
  function setData(el, data) {
    Object.keys(data).forEach(function (key) {
      if (data[key] !== null && data[key] !== undefined) {
        el.setAttribute("data-" + key, data[key]);
      } else {
        el.removeAttribute("data-" + key); /* šablóna v HTML má ukážkovú hodnotu – bez údaju nesmie ostať */
      }
    });
  }

  function addStation(s) {
    var distance = formatDistance(s.distance_m);
    var sub = availableText(s.available) + (distance ? " · " + distance : "");
    var by = s.available_by_type;
    var data = {
      station: s.code,
      name: s.name,
      distance: s.distance_m,
      sub: sub,
      counts: [by.mestsky, by.juniorsky, by.seniorsky].join(" ")
    };
    var item = templates.stationItem.cloneNode(true);
    setData(item, data);
    item.querySelector(".map-item__title").textContent = s.name;
    item.querySelector(".map-item__meta").textContent = sub;
    list.appendChild(item);

    var marker = templates.stationMarker.cloneNode(true);
    setData(marker, data);
    marker.className = "marker " + (s.available ? "marker--station" : "marker--station-empty");
    marker.querySelector("img").src = "../assets/icons/map/marker-station" + (s.available ? "" : "-empty") + ".svg";
    marker.querySelector(".marker__num").textContent = s.available;
    marker.setAttribute("aria-label", "Stanovište " + s.name + (s.address ? ", " + s.address : "") + ", " + availableText(s.available));
    place(marker, s.lat, s.lng, 40, 51);
    canvas.querySelector(".marker-me").before(marker);
  }

  function addBike(b) {
    var type = Api.TYPE_SHORT[b.type];
    var data = {
      bike: b.number,
      type: b.type,
      status: b.status,
      distance: b.distance_m,
      place: b.station_name || "Mimo stanovišťa"
    };
    var item = templates.bikeItem.cloneNode(true);
    setData(item, data);
    item.querySelector(".map-item__title").textContent = "Bajk č. " + b.number;
    var distance = formatDistance(b.distance_m);
    item.querySelector(".map-item__meta").textContent = type + (distance ? " · " + distance : "");
    Api.badge(item.querySelector(".badge"), STATUS[b.status]);
    list.appendChild(item);

    var marker = templates.bikeMarker.cloneNode(true);
    setData(marker, data);
    marker.className = "marker marker--bike";
    marker.querySelector("img").src = MARKER + b.status + ".svg";
    marker.setAttribute("aria-label", "Bajk č. " + b.number + ", " + type + ", " + STATUS[b.status][0].toLowerCase());
    place(marker, b.lat, b.lng, 62, 75);
    canvas.querySelector(".marker-me").before(marker);
  }

  var requestId = 0; /* poradie požiadaviek: starší, neskôr došlý výsledok už nič neprepíše */
  var shownId = 0;

  /* coords = { lat, lng } z tlačidla „Moja poloha"; bez nich server vzdialenosti nepošle */
  async function load(coords) {
    var id = ++requestId;
    var where = coords ? "?lat=" + coords.lat + "&lng=" + coords.lng : ""; /* server dopočíta vzdialenosti */
    var data = await Promise.all([Api.get("/stations" + where), Api.get("/bikes" + where)]);
    if (id < shownId) {
      return;
    }
    shownId = id;
    center = coords || CENTER;
    /* ukážkové položky a značky z HTML nahradíme skutočnými */
    list.innerHTML = "";
    canvas.querySelectorAll(".marker, .marker--cluster").forEach(function (el) {
      el.remove();
    });
    data[0].forEach(addStation);
    data[1].forEach(addBike);
    if (coords) {
      sortList();
    }
    bikes = document.querySelectorAll("[data-bike]");
    stations = document.querySelectorAll("[data-station]");
    var sub = document.querySelector(".map-panel__sub");
    sub.textContent = "Zoradené podľa vzdialenosti";
    sub.hidden = !coords; /* bez polohy zoznam nie je podľa vzdialenosti zoradený */
    apply();
  }

  /* Stanovištia aj bajky v jednom zozname od najbližšieho; položky bez vzdialenosti na koniec */
  function sortList() {
    var items = Array.prototype.slice.call(list.children);
    items.sort(function (a, b) {
      var da = distanceOf(a);
      var db = distanceOf(b);
      if (da === null || db === null) {
        return da === db ? 0 : da === null ? 1 : -1;
      }
      return da - db;
    });
    items.forEach(function (item) {
      list.appendChild(item);
    });
  }

  Api.whenReady(load());

  /* ---------- Moja poloha ---------- */
  var sheet = document.querySelector(".map-sheet");
  var locateButton = document.querySelector("[data-locate]");
  var locating = false;
  var LOCATION_ERRORS = {
    1: "Prístup k polohe je zakázaný. Povoľte ho v nastaveniach prehliadača a skúste to znova.",
    2: "Vašu polohu sa nepodarilo zistiť. Skontrolujte, či máte zapnuté GPS, a skúste to znova.",
    3: "Zisťovanie polohy trvalo príliš dlho. Skúste to znova."
  };

  function locationFailed(message, title) {
    Api.alert(sheet, message, {
      kind: "warning",
      title: title || "Polohu sa nepodarilo zistiť",
      before: sheet.querySelector("[data-panel]")
    });
  }

  function locateDone() {
    locating = false;
    locateButton.removeAttribute("aria-busy");
  }

  function locate() {
    if (locating) {
      return;
    }
    if (!navigator.geolocation) {
      locationFailed("Tento prehliadač nepodporuje zisťovanie polohy.");
      return;
    }
    locating = true;
    locateButton.setAttribute("aria-busy", "true");
    try {
      navigator.geolocation.getCurrentPosition(
        function (position) {
          var coords = { lat: position.coords.latitude, lng: position.coords.longitude };
          load(coords)
            .then(function () {
              Api.hideAlert(sheet);
            })
            .catch(function (error) {
              /* zoznam ostane taký, aký bol; používateľ dostane hlásenie */
              locationFailed((error && error.message) || "Skúste to znova.", "Údaje sa nepodarilo načítať");
            })
            .then(locateDone);
        },
        function (error) {
          locationFailed(LOCATION_ERRORS[error && error.code] || "Polohu sa nepodarilo zistiť. Skúste to znova.");
          locateDone();
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    } catch (error) {
      locationFailed("Polohu sa nepodarilo zistiť. Skúste to znova.");
      locateDone();
    }
  }

  if (locateButton) {
    locateButton.addEventListener("click", locate);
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
    document.querySelector('[data-panel="bike"] .photo-slot').src = Api.bikePhoto(item.getAttribute("data-type"));
    detail("type").textContent = item.querySelector(".map-item__meta").textContent.split(" · ")[0] + " bicykel";
    detail("badge").className = badge.className;
    detail("badge").textContent = badge.textContent;
    var distance = formatDistance(distanceOf(item));
    detail("distance").closest(".kv__row").hidden = !distance; /* bez vzdialenosti sa riadok nezobrazí */
    if (distance) {
      detail("distance").textContent = distance;
    }
    Api.setText(document, detail("place"), item.getAttribute("data-place"));
    detail("unlock").hidden = item.getAttribute("data-status") !== "available";
    select(number);
    focusPanel("bike");
  }

  function openStation(el) {
    var counts = el.getAttribute("data-counts").split(" ");
    document.getElementById("mapa-stanoviste").textContent = el.getAttribute("data-name");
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
