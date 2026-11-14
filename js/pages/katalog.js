/* =========================================================
   Katalóg bicyklov – filter podľa typu (čipy)
   ========================================================= */
(function () {
  "use strict";

  var groups = document.querySelectorAll("[data-filter-group]");
  var cards = document.querySelectorAll("[data-filter-list] [data-bike-type]");
  var count = document.querySelector("[data-filter-count]");

  function countText(n) {
    if (n === 1) {
      return "Zobrazený 1 typ bicykla";
    }
    if (n >= 2 && n <= 4) {
      return "Zobrazené " + n + " typy bicyklov";
    }
    return "Zobrazených " + n + " typov bicyklov";
  }

  function apply(filter) {
    var shown = 0;
    cards.forEach(function (card) {
      var visible = filter === "vsetky" || card.getAttribute("data-bike-type") === filter;
      card.hidden = !visible;
      if (visible) {
        shown += 1;
      }
    });
    /* oba rady čipov (desktop aj mobil) držíme v rovnakom stave */
    groups.forEach(function (group) {
      group.querySelectorAll("[data-filter]").forEach(function (chip) {
        chip.classList.toggle("is-active", chip.getAttribute("data-filter") === filter);
      });
    });
    if (count) {
      count.textContent = countText(shown);
    }
  }

  groups.forEach(function (group) {
    group.addEventListener("click", function (ev) {
      var chip = ev.target.closest("[data-filter]");
      if (chip) {
        apply(chip.getAttribute("data-filter"));
      }
    });
  });

  /* Odkaz z inej stránky môže predvoliť filter: katalog.html?typ=juniorsky */
  var preset = new URLSearchParams(window.location.search).get("typ");
  if (preset && document.querySelector('[data-filter="' + preset + '"]')) {
    apply(preset);
  }
})();
