/* =========================================================
   Moje dokumenty – zoznam zo servera; zobraziť, stiahnuť a vytlačiť dokument
   ========================================================= */
(function () {
  "use strict";

  var list = document.querySelector(".doc-list");
  var ACTIONS = { view: "Zobraziť", download: "Stiahnuť", print: "Vytlačiť" };

  /* Jedna položka zoznamu podľa šablóny (prvá položka v HTML) */
  function fill(item, doc) {
    item.setAttribute("data-url", doc.url);
    Api.setText(item, ".doc-item__title", doc.title);
    Api.setText(item, ".doc-item__meta", Api.date(doc.date));
    var badge = item.querySelector(".doc-item__badge");
    badge.className = "badge doc-item__badge " + (doc.kind === "terms" ? "badge--info" : "badge--success");
    badge.textContent = doc.status;
    item.querySelectorAll("[data-doc]").forEach(function (button) {
      button.setAttribute("aria-label", ACTIONS[button.getAttribute("data-doc")] + " – " + doc.title);
    });
    return item;
  }

  Api.whenReady(
    Api.get("/me/documents").then(function (docs) {
      Api.renderList(list, docs, fill, "Zatiaľ nemáte žiadne dokumenty.");
    })
  );

  list.addEventListener("click", function (event) {
    var button = event.target.closest("[data-doc]");
    if (!button) {
      return;
    }
    var url = button.closest(".doc-item").getAttribute("data-url");
    var action = button.getAttribute("data-doc");

    if (action === "view") {
      window.open(url, "_blank", "noopener");
    } else if (action === "download") {
      /* zmluvu a protokol server pošle ako súbor (?download=true), podmienky sa uložia ako stránka */
      var link = document.createElement("a");
      link.href = url.indexOf("/api/") === 0 ? url + "?download=true" : url;
      link.download = "";
      link.click();
    } else {
      /* dokument v novom okne a po načítaní hneď dialóg tlače */
      var win = window.open(url, "_blank");
      if (win) {
        win.addEventListener("load", function () {
          win.print();
        });
      }
    }
  });
})();
