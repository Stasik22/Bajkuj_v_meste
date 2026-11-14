/* =========================================================
   Detail bicykla – výber náhľadu v galérii (zástupné obrázky)
   ========================================================= */
(function () {
  "use strict";

  var thumbs = document.querySelectorAll("[data-gallery-index]");
  var counter = document.querySelector("[data-gallery-count]");

  thumbs.forEach(function (thumb) {
    thumb.addEventListener("click", function () {
      thumbs.forEach(function (t) {
        t.classList.toggle("is-active", t === thumb);
      });
      counter.textContent = thumb.getAttribute("data-gallery-index") + " / " + thumbs.length;
    });
  });
})();
