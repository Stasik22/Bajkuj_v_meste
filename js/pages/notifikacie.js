/* =========================================================
   Notifikácie – filter čipmi (Všetky, Neprečítané, Platby, Prenájom)
   ========================================================= */
(function () {
  "use strict";

  var chips = document.querySelectorAll("[data-filter]");
  var groups = document.querySelectorAll("[data-group]");

  function matches(item, filter) {
    if (filter === "unread") {
      return item.classList.contains("notif--unread");
    }
    return filter === "all" || item.getAttribute("data-category") === filter;
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var filter = chip.getAttribute("data-filter");
      chips.forEach(function (c) {
        c.classList.toggle("is-active", c === chip);
      });
      groups.forEach(function (group) {
        var shown = 0;
        group.querySelectorAll(".notif").forEach(function (item) {
          item.hidden = !matches(item, filter);
          shown += item.hidden ? 0 : 1;
        });
        group.hidden = shown === 0;
      });
    });
  });
})();
