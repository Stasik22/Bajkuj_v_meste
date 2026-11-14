/* =========================================================
   Podmienky nájmu – zvýraznenie aktuálnej časti v obsahu (desktop)
   a výber „Prejsť na časť" (mobil)
   ========================================================= */
(function () {
  "use strict";

  var links = document.querySelectorAll(".terms-toc__link");
  var sections = document.querySelectorAll("[data-terms-section]");
  var jump = document.querySelector("[data-terms-jump]");

  function setCurrent(id) {
    links.forEach(function (link) {
      link.classList.toggle("is-active", link.getAttribute("href") === "#" + id);
    });
    if (jump && jump.value !== id) {
      jump.value = id;
    }
  }

  if ("IntersectionObserver" in window && sections.length) {
    var visible = {};
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          visible[entry.target.id] = entry.isIntersecting;
        });
        for (var i = 0; i < sections.length; i += 1) {
          if (visible[sections[i].id]) {
            setCurrent(sections[i].id);
            break;
          }
        }
      },
      { rootMargin: "-120px 0px -55% 0px" }
    );
    sections.forEach(function (s) {
      observer.observe(s);
    });
  }

  links.forEach(function (link) {
    link.addEventListener("click", function () {
      setCurrent(link.getAttribute("href").slice(1));
    });
  });

  if (jump) {
    jump.addEventListener("change", function () {
      var target = document.getElementById(jump.value);
      if (target) {
        target.scrollIntoView();
        var heading = target.querySelector("h2");
        if (heading) {
          heading.setAttribute("tabindex", "-1");
          heading.focus({ preventScroll: true });
        }
      }
    });
  }
})();
