/* =========================================================
   Obrazovky krok za krokom (odomknutie, zamknutie, rezervácia, platba, môj prenájom)
   <main data-steps data-start="…" data-start-mobile="…" data-back="stránka.html">
     <section data-step="…" data-header-title="…" data-dark> …
   data-go="krok"        – tlačidlo prepne na krok
   data-back-step        – späť na predchádzajúci krok, inak na stránku z data-back
   form data-next="krok" – po úspešnej validácii prepne na krok
                           (zvolený prepínač s vlastným data-next má prednosť)
   form data-async       – krok neprepína sám; najprv sa čaká na server
                           a skript stránky zavolá Steps.show("krok")
   ========================================================= */

const main = document.querySelector("[data-steps]");
const screenTitle = document.querySelector("[data-screen-title]");
const defaultTitle = screenTitle.textContent;
const visited = [];
let currentStep = null;

// Zobrazí krok; pri návrate späť (remember = false) sa krok neuloží do histórie
function show(name, remember = true) {
  const step = main.querySelector(`[data-step="${name}"]`);
  if (currentStep && remember) visited.push(currentStep);
  currentStep = name;

  for (const section of main.querySelectorAll("[data-step]")) {
    section.hidden = section !== step;
  }
  // tmavá obrazovka (skenovanie) a nadpis v hornej lište na mobile
  document.querySelector(".app").classList.toggle("is-dark", step.hasAttribute("data-dark"));
  screenTitle.textContent = step.dataset.headerTitle || defaultTitle;
  window.scrollTo(0, 0);
}

// Tlačidlá „ďalší krok" a „späť"
document.addEventListener("click", (event) => {
  const next = event.target.closest("[data-go]");
  if (next) {
    show(next.dataset.go);
  } else if (event.target.closest("[data-back-step]")) {
    if (visited.length) {
      show(visited.pop(), false);
    } else {
      window.location.href = main.dataset.back;
    }
  }
});

// Formulár s data-next po úspešnej validácii prepne na ďalší krok
for (const form of main.querySelectorAll("form[data-next]:not([data-async])")) {
  form.addEventListener("form-valid", () => {
    const choice = form.querySelector("input:checked[data-next]");
    show((choice || form).dataset.next);
  });
}

// Prvý krok (na mobile môže byť iný, napr. skenovanie QR kódu)
const isMobile = window.matchMedia("(max-width: 1023px)").matches;
show((isMobile && main.dataset.startMobile) || main.dataset.start);

// Pre skripty stránok, ktoré prepínajú kroky až po odpovedi servera
window.Steps = { show, current: () => currentStep };
