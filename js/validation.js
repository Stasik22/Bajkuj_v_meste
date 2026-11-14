/* Validácia formulárov <form data-validate novalidate> (nič sa neodosiela).
   Chyba sa zobrazí pod poľom (id „pole-error"), obal poľa dostane .has-error.
   Pravidlá: required, type="email", data-match, data-rule="phone|postal|date|password|card|expiry|digits".
   Keď je všetko v poriadku, formulár vyvolá udalosť „form-valid". */

const MESSAGES = {
  required: "Toto pole je povinné.",
  requiredCheck: "Na pokračovanie je potrebný váš súhlas.",
  requiredSelect: "Vyberte jednu z možností.",
  email: "Zadajte e-mail v tvare meno@domena.sk.",
  phone: "Zadajte telefónne číslo v tvare +421 900 000 000.",
  postal: "Zadajte PSČ v tvare 917 01.",
  date: "Zadajte dátum v tvare DD. MM. RRRR.",
  dateMin: "Dátum nemôže byť v minulosti.",
  password: "Heslo musí mať aspoň 8 znakov vrátane čísla.",
  match: "Heslá sa nezhodujú.",
  card: "Číslo karty nie je úplné.",
  expiry: "Zadajte platnosť v tvare MM/RR.",
  expired: "Platnosť karty už vypršala.",
  digits: "Zadajte {n} číslice."
};

// Ponechá z textu len číslice
const onlyDigits = (text) => text.replace(/\D/g, "");

// E-mail obsahuje „@" a „." a žiadnu medzeru
const isEmailValid = (text) => text.includes("@") && text.includes(".") && !text.includes(" ");

// Telefón má 9 až 12 číslic
const isPhoneValid = (text) => onlyDigits(text).length >= 9 && onlyDigits(text).length <= 12;

// PSČ má presne 5 číslic (medzera je povolená)
const isPostalCodeValid = (text) => onlyDigits(text).length === 5 && onlyDigits(text) === text.replace(" ", "");

// Číslo karty má presne 16 číslic
const isCardNumberValid = (text) => onlyDigits(text).length === 16;

// Heslo má aspoň 8 znakov a aspoň jednu číslicu
const isPasswordValid = (text) => text.length >= 8 && onlyDigits(text).length > 0;

// Platnosť je „MM/RR" a mesiac je 1 až 12
function isExpiryValid(text) {
  const month = Number(text.slice(0, 2));
  return text.length === 5 && text[2] === "/" && onlyDigits(text).length === 4 && month >= 1 && month <= 12;
}

// Karta platí do konca mesiaca „MM/RR"
function isExpired(text) {
  const [month, year] = text.split("/");
  return new Date(2000 + Number(year), Number(month), 1) <= new Date();
}

// Dátum „DD. MM. RRRR" → Date, neexistujúci dátum (napr. 31. 02.) → null
function toDate(text) {
  const [day, month, year] = text.split(".").map((part) => Number(part.trim()));
  const date = new Date(year, month - 1, day);
  const exists = date.getDate() === day && date.getMonth() === month - 1 && date.getFullYear() === year;
  return exists && text.split(".").length === 3 ? date : null;
}

// Dátum je pred dnešným dňom
function isInPast(date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date < today;
}

// Text chyby pre pole; prázdny reťazec = pole je v poriadku
function check(field) {
  const value = field.value.trim();
  const rule = field.dataset.rule;

  if (field.validity.valueMissing || (field.required && !value)) {
    if (field.type === "checkbox") return MESSAGES.requiredCheck;
    return field.tagName === "SELECT" ? MESSAGES.requiredSelect : MESSAGES.required;
  }
  if (!value || field.type === "checkbox") return "";
  if (field.type === "email" && !isEmailValid(value)) return MESSAGES.email;
  if (rule === "phone" && !isPhoneValid(value)) return MESSAGES.phone;
  if (rule === "postal" && !isPostalCodeValid(value)) return MESSAGES.postal;
  if (rule === "password" && !isPasswordValid(value)) return MESSAGES.password;
  if (rule === "card" && !isCardNumberValid(value)) return MESSAGES.card;
  if (rule === "expiry" && !isExpiryValid(value)) return MESSAGES.expiry;
  if (rule === "expiry" && isExpired(value)) return MESSAGES.expired;
  if (rule === "digits" && value.length !== Number(field.dataset.length)) {
    return MESSAGES.digits.replace("{n}", field.dataset.length);
  }
  if (rule === "date" && !toDate(value)) return MESSAGES.date;
  if (rule === "date" && "minToday" in field.dataset && isInPast(toDate(value))) return MESSAGES.dateMin;
  if (field.dataset.match && value !== document.querySelector(field.dataset.match).value) return MESSAGES.match;
  return "";
}

// Zobrazí alebo skryje chybu pod poľom
function showError(field, text) {
  field.closest(".field, .check").classList.toggle("has-error", Boolean(text));
  const error = document.getElementById(field.id + "-error");
  if (error) {
    error.querySelector("[data-error-text]").textContent = text;
    error.hidden = !text;
  }
}

// Počas písania: číslo karty po štvoriciach, platnosť MM/RR, inde len číslice
function format(field, event) {
  const rule = field.dataset.rule;
  const digits = onlyDigits(field.value);
  if (rule === "card") {
    const groups = [digits.slice(0, 4), digits.slice(4, 8), digits.slice(8, 12), digits.slice(12, 16)];
    field.value = groups.filter((group) => group).join(" ");
  } else if (rule === "expiry") {
    const deleting = event.inputType === "deleteContentBackward";
    const addSlash = digits.length > 2 || (digits.length === 2 && !deleting);
    field.value = addSlash ? digits.slice(0, 2) + "/" + digits.slice(2, 4) : digits;
  } else if (rule === "digits") {
    field.value = digits.slice(0, Number(field.dataset.length));
  }
}

for (const form of document.querySelectorAll("form[data-validate]")) {
  // prepínače sa nekontrolujú – každá skupina má predvolenú možnosť
  const fields = [...form.elements].filter(
    (el) => ["INPUT", "SELECT", "TEXTAREA"].includes(el.tagName) && el.type !== "radio" && !el.disabled
  );

  for (const field of fields) {
    // po zmene poľa sa zobrazí chyba, počas písania sa opravená chyba hneď skryje
    field.addEventListener("change", () => showError(field, check(field)));
    field.addEventListener("input", (event) => {
      format(field, event);
      if (field.closest(".has-error") && !check(field)) showError(field, "");
    });
  }

  // odoslanie: skontroluje všetky polia, fokus na prvé chybné
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const errors = fields.filter((field) => {
      const text = check(field);
      showError(field, text);
      return text;
    });
    if (errors.length) {
      errors[0].focus();
    } else {
      form.dispatchEvent(new Event("form-valid"));
    }
  });

  form.addEventListener("reset", () => fields.forEach((field) => showError(field, "")));
}
