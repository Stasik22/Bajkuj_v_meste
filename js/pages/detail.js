/* =========================================================
   Detail bicykla – údaje podľa typu v adrese (?typ=mestsky|juniorsky|seniorsky)
   a výber fotky v galérii
   ========================================================= */
(function () {
  "use strict";

  var PHOTOS = "../assets/photos/";

  /* position = ktorá časť fotky je vidieť vo výreze */
  var BIKES = {
    mestsky: {
      name: "Mestský bicykel",
      badge: "Štandardný",
      lead: "Komfortný mestský bicykel so spoľahlivým zámkom – ideálny dopravný prostriedok na krátke vzdialenosti. V lete na kúpalisko, v zime na trhy.",
      leadMobile: "Komfortný mestský bicykel so spoľahlivým zámkom – ideálny dopravný prostriedok na krátke vzdialenosti.",
      specType: "Štandardný mestský bicykel",
      specTypeMobile: "Štandardný mestský",
      specGear: "Zámok, nosič na tašky či debničku",
      specGearMobile: "Zámok, nosič",
      photos: [
        { file: "bike-city.jpg", position: "50% 78.5%", alt: "Žltý mestský bicykel s predným nosičom a košíkom." },
        { file: "bike-city-orange.jpg", position: "50% 63%", alt: "Oranžový bicykel s prepravkou opretý o zábradlie pri kanáli." },
        { file: "bike-city-baskets.jpg", position: "50% 50%", alt: "Červený a žltý bicykel s kovovými košíkmi v stojane." },
        { file: "bike-city-street.jpg", position: "50% 50%", alt: "Rad žltých bicyklov na chodníku pod stromami." }
      ]
    },
    juniorsky: {
      name: "Juniorský bicykel",
      badge: "Juniorský · limitovaný počet",
      lead: "Pre mládež a dospelých nižšieho vzrastu.",
      leadMobile: "Pre mládež a dospelých nižšieho vzrastu.",
      specType: "Juniorský bicykel",
      specTypeMobile: "Juniorský",
      specGear: "Zámok, menší rám – [rozmer doplniť]",
      specGearMobile: "Zámok, menší rám",
      photos: [
        { file: "bike-junior-yellow.jpg", position: "50% 70%", alt: "Dva žlté bicykle s košíkmi zaparkované na chodníku pri bielej stene." },
        { file: "bike-junior-row.jpg", position: "50% 45%", alt: "Rad farebných bicyklov s košíkmi, vpredu žltý." }
      ]
    },
    seniorsky: {
      name: "Seniorský bicykel",
      badge: "Seniorský · limitovaný počet",
      lead: "S nižším posedom a prispôsobenými riadidlami.",
      leadMobile: "S nižším posedom a prispôsobenými riadidlami.",
      specType: "Seniorský bicykel",
      specTypeMobile: "Seniorský",
      specGear: "Zámok, nižší posed, ľahké nasadanie",
      specGearMobile: "Zámok, nižší posed",
      photos: [
        { file: "bike-senior-red.jpg", position: "50% 85%", alt: "Červený bicykel s nízkym rámom opretý o stenu domu." },
        { file: "bike-senior-classic.jpg", position: "50% 100%", alt: "Čierny klasický bicykel pri tyrkysových dverách." }
      ]
    }
  };

  /* Chýbajúci alebo neznámy typ = mestský bicykel */
  var type = Object.keys(BIKES).indexOf(Api.param("typ")) !== -1 ? Api.param("typ") : "mestsky";
  var bike = BIKES[type];

  /* ---------- Texty ---------- */

  /* Prvok má dve verzie textu: pre desktop a pre mobil */
  function fillTexts(parent, desktop, mobile) {
    parent.querySelector(".desktop-only").textContent = desktop;
    parent.querySelector(".mobile-only").textContent = mobile;
  }

  document.title = bike.name + " – Bajkuj v meste";
  document.querySelector(".breadcrumbs__list .is-active").textContent = bike.name;
  document.querySelector(".product__title").textContent = bike.name;
  document.querySelector(".product__info .badge").textContent = bike.badge;
  fillTexts(document.querySelector(".product__lead"), bike.lead, bike.leadMobile);
  fillTexts(document.querySelector('[data-spec="typ"]'), bike.specType, bike.specTypeMobile);
  fillTexts(document.querySelector('[data-spec="vybava"]'), bike.specGear, bike.specGearMobile);

  /* ---------- Galéria ---------- */
  var main = document.querySelector("[data-gallery-main]");
  var counter = document.querySelector("[data-gallery-count]");
  var thumbs = document.querySelectorAll("[data-gallery-thumb]");
  var total = bike.photos.length;
  var shown = 0; /* index práve zobrazenej fotky */

  function showPhoto(index) {
    var photo = bike.photos[index];
    shown = index;
    main.src = PHOTOS + photo.file;
    main.alt = photo.alt;
    main.style.objectPosition = photo.position;
    counter.textContent = index + 1 + " / " + total;
    thumbs.forEach(function (thumb, i) {
      thumb.classList.toggle("is-active", i === index);
    });
  }

  thumbs.forEach(function (thumb, index) {
    var photo = bike.photos[index];
    thumb.hidden = !photo; /* typ môže mať menej fotiek ako náhľadov */
    if (!photo) {
      return;
    }
    var image = thumb.querySelector("img");
    image.src = PHOTOS + photo.file;
    image.style.objectPosition = photo.position;
    thumb.setAttribute("aria-label", "Fotografia " + (index + 1) + (total === 4 ? " zo " : " z ") + total);
    thumb.addEventListener("click", function () {
      showPhoto(index);
    });
  });

  showPhoto(0);

  /* Na mobile nie sú náhľady – ťuknutím na fotku sa zobrazí ďalšia (po poslednej opäť prvá) */
  main.addEventListener("click", function () {
    showPhoto((shown + 1) % total);
  });

  /* ---------- Ďalšie bicykle a registrácia záujmu o tento typ ---------- */
  document.querySelectorAll(".more-bikes__grid [data-bike-type]").forEach(function (card) {
    card.hidden = card.getAttribute("data-bike-type") === type;
  });

  document.querySelectorAll(".product__info [data-register-cta], .sticky-cta [data-register-cta]").forEach(function (link) {
    link.setAttribute("href", "registracia-zaujmu.html?typ=" + type);
  });
})();
