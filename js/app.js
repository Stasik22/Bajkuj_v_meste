/* =========================================================
   Spoločné pre všetky stránky: mobilné menu a panel „Viac"
   Tlačidlo s data-target="id-panelu" panel zobrazí alebo skryje.
   ========================================================= */

for (const toggle of document.querySelectorAll("[data-target]")) {
  const panel = document.getElementById(toggle.dataset.target);
  toggle.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
  });
}
