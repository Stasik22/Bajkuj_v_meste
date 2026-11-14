/* =========================================================
   Notifikácie – načítanie zo servera, filter čipmi (Všetky, Neprečítané, Platby,
   Prenájom) a označenie ako prečítané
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

  var unreadCount = document.querySelector('[data-filter="unread"] span span');
  var markAll = document.querySelector(".notif-tools > .btn");
  var activeFilter = "all";

  function isToday(value) {
    return new Date(value).toDateString() === new Date().toDateString();
  }

  function updateUnread() {
    var count = document.querySelectorAll(".notif--unread").length;
    unreadCount.textContent = String(count);
    markAll.disabled = count === 0;
    document.querySelectorAll('a[href="notifikacie.html"] .count').forEach(function (el) {
      el.textContent = String(count);
      el.hidden = !count;
    });
  }

  function applyFilter() {
    groups.forEach(function (group) {
      var shown = 0;
      group.querySelectorAll(".notif").forEach(function (item) {
        item.hidden = !matches(item, activeFilter);
        shown += item.hidden ? 0 : 1;
      });
      group.hidden = shown === 0;
    });
  }

  Api.whenReady(
    Api.get("/me/notifications?limit=100").then(function (items) {
      var today = items.filter(function (n) {
        return isToday(n.created_at);
      });
      var earlier = items.filter(function (n) {
        return !isToday(n.created_at);
      });
      Api.renderList(groups[0].querySelector(".notif-list"), today, Api.fillNotification);
      Api.renderList(groups[1].querySelector(".notif-list"), earlier, Api.fillNotification);
      if (!items.length) {
        var empty = document.createElement("p");
        empty.className = "list-empty";
        empty.textContent = "Zatiaľ nemáte žiadne notifikácie.";
        groups[1].after(empty);
      }
      applyFilter();
      updateUnread();
    })
  );

  /* klik na notifikáciu ju označí ako prečítanú */
  document.addEventListener("click", function (event) {
    var item = event.target.closest(".notif--unread[data-id]");
    if (!item) {
      return;
    }
    item.classList.remove("notif--unread");
    updateUnread();
    Api.post("/me/notifications/" + item.getAttribute("data-id") + "/read").catch(function () {
      item.classList.add("notif--unread");
      updateUnread();
    });
  });

  markAll.addEventListener("click", function () {
    markAll.disabled = true;
    Api.post("/me/notifications/read-all")
      .then(function () {
        document.querySelectorAll(".notif--unread").forEach(function (item) {
          item.classList.remove("notif--unread");
        });
        applyFilter();
        updateUnread();
      })
      .catch(function (error) {
        markAll.disabled = false;
        Api.alert(document.querySelector("main"), error.message);
      });
  });

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      activeFilter = chip.getAttribute("data-filter");
      chips.forEach(function (c) {
        c.classList.toggle("is-active", c === chip);
      });
      applyFilter();
    });
  });
})();
