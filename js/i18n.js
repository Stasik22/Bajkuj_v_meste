/* Lightweight frontend localization for Bajkuj v meste.
   English is the default source language; Slovak is selectable. */
(function () {
  "use strict";

  var sourceAliases = {
    "Bajkuj v meste – Žltý bajk, mestský bicykel na celý rok v Trnave": ["Bajkuj v meste – Yellow Bike, a city bike for the whole year in Trnava"],
    "Žltý bajk – komfortný mestský bicykel na dlhodobý prenájom pre obyvateľov mesta Trnava a študentov trnavských stredných škôl. 30 € na 365 dní.": ["Yellow Bike – a comfortable city bike for long-term rental by Trnava residents and secondary school students. €30 for 365 days."],
    "Mapa Žltých bajkov a stanovíšť v Trnave so zoznamom bajkov v okolí a filtrami.": ["Map of Yellow Bikes and stations in Trnava, with a nearby bike list and filters."],
    "Osobné údaje, adresa pobytu a prihlasovanie do účtu Bajkuj v meste.": ["Personal details, residential address and Bajkuj v meste account login."],
    "Prihláste sa do svojho účtu Bajkuj v meste.": ["Log in to your Bajkuj v meste account."],
    "Bicykle – Bajkuj v meste": ["Bikes – Bajkuj v meste"],
    "Moje dokumenty": ["My documents"], "Moje dokumenty – Môj účet – Bajkuj v meste": ["My documents – My account – Bajkuj v meste"],
    "Moje prenájmy – Môj účet – Bajkuj v meste": ["My rentals – My account – Bajkuj v meste"],
    "Notifikácie – Môj účet – Bajkuj v meste": ["Notifications – My account – Bajkuj v meste"],
    "Platby – Môj účet – Bajkuj v meste": ["Payments – My account – Bajkuj v meste"],
    "Platobné karty – Bajkuj v meste": ["Payment cards – Bajkuj v meste"],
    "Nové heslo – Bajkuj v meste": ["New password – Bajkuj v meste"],
    "Platba – Bajkuj v meste": ["Payment – Bajkuj v meste"],
    "Odomknúť bajk – Bajkuj v meste": ["Unlock bike – Bajkuj v meste"],
    "Nový prenájom – Bajkuj v meste": ["New rental – Bajkuj v meste"],
    "Môj prenájom – Bajkuj v meste": ["My rental – Bajkuj v meste"],
    "Aktívny prenájom a história prenájmov.": ["Active rental and rental history."],
    "Bajk a obdobie": ["Bike and period"], "Obdobie prenájmu": ["Rental period"],
    "Cena": ["Price"], "Dostupnosť": ["Availability"], "Parameter": ["Parameter"],
    "Cena a platba": ["Price and payment"], "Kto si môže prenajať bajk": ["Who can rent a bike"],
    "Podpis zmluvy a prevzatie": ["Signing the contract and collection"], "Servis a poškodenie": ["Maintenance and damage"],
    "Krádež a vandalizmus": ["Theft and vandalism"], "Predčasné vrátenie": ["Early return"],
    "Mládež a dospelí nižšieho vzrastu": ["Teenagers and shorter adults"],
    "Jazdci, ktorým vyhovuje nižší posed": ["Riders who prefer a lower riding position"],
    "Juniorské a seniorské bicykle ponúkame v limitovanom počte.": ["Junior and senior bikes are available in limited numbers."],
    "Juniorské a seniorské bicykle ponúkame v limitovanom počte.": ["Junior and senior bikes are available in limited numbers."],
    "Juniorský · limitovaný počet": ["Junior · limited availability"], "Seniorský · limitovaný počet": ["Senior · limited availability"],
    "Limitovaný počet · nižší posed": ["Limited availability · lower riding position"], "Limitovaný počet · pre nižší vzrast": ["Limited availability · for shorter riders"],
    "Mestský bicykel na celý rok": ["City bike for the whole year"], "Kvalitný zámok": ["Quality lock"],
    "Odvezie aj dieťa či nákup": ["Carries a child or your shopping"],
    "Bezpečnosť je u nás na prvom mieste, preto sme každý Žltý bajk vybavili kvalitným zámkom. Už žiaden ukradnutý bicykel!": ["Safety comes first, so every Yellow Bike is equipped with a quality lock. No more stolen bikes!"],
    "Nemáte si kam uložiť nákup? Na bajk si môžete pripevniť tašky či debničku. Odvoz dieťaťa do škôlky? Žiadny problém.": ["Nowhere to put your shopping? Attach bags or a crate to your bike. Taking your child to kindergarten? No problem."],
    "V lete na kúpalisko, v zime na trhy. Jazdite po Trnave neobmedzene 24/7 celý rok aj počas zimných mesiacov.": ["Ride to the swimming pool in summer and the markets in winter. Enjoy unlimited rides around Trnava 24/7 all year, including winter."],
    "Chodíte na strednú školu v Trnave? Kombinujte verejnú dopravu so Žltým bajkom.": ["Do you attend secondary school in Trnava? Combine public transport with the Yellow Bike."],
    "Chodíte na strednú školu v Trnave? Kombinujte verejnú dopravu so Žltým bajkom. Ušetríš čas aj peniaze.": ["Do you attend secondary school in Trnava? Combine public transport with the Yellow Bike and save time and money."],
    "Aj pre študentov trnavských stredných škôl. Ak ešte nemáte 18 rokov, nájomcom je váš zákonný zástupca.": ["Also available to students of Trnava secondary schools. If you are under 18, your legal guardian must be the renter."],
    "Ak ešte nemáte 18 rokov, nájomcom je váš zákonný zástupca.": ["If you are under 18, your legal guardian must be the renter."],
    "Cena prenájmu Žltého bajku je 30 € na rok. Zaplatiť môžete pohodlne v klientskom centre mestského úradu v hotovosti alebo platobnou kartou.": ["The Yellow Bike rental costs €30 per year. You can conveniently pay in cash or by card at the City Hall customer service centre."],
    "Cena za nájom je 30 € na 365 dní. Za prenájom môžete zaplatiť v hotovosti alebo platobnou kartou v klientskom centre mestského úradu.": ["The rental costs €30 for 365 days. You can pay in cash or by card at the City Hall customer service centre."],
    "Platba v hotovosti alebo platobnou kartou pri podpise zmluvy.": ["Pay in cash or by payment card when signing the contract."],
    "Bajk môžete vrátiť aj skôr – stačí požiadať o jeho vrátenie a uviesť dôvod. Proces vrátenia si dohodneme.": ["You can return the bike early – simply request its return and provide a reason. We will agree on the return process."],
    "Bajk môžete vrátiť aj skôr – stačí požiadať o jeho vrátenie na e-mailovej adrese bajkujvmeste@trnava.sk a uviesť dôvod predčasného vrátenia. Proces vrátenia si dohodneme.": ["You can return the bike early by emailing bajkujvmeste@trnava.sk and stating the reason. We will agree on the return process."],
    "V prípade, že sa Vám s bajkom stane niečo závažné, napíšte nám na bajkujvmeste@trnava.sk a uveďte, o aký problém ide. Bežné opravy zabezpečuje nájomca.": ["If something serious happens to your bike, email bajkujvmeste@trnava.sk and describe the problem. The renter is responsible for routine repairs."],
    "V prípade krádeže či vandalizmu s výrazným poškodením bicykla kontaktujte políciu a čo najskôr informujte prenajímateľa. Kontakty sú uvedené v zmluve. [Podmienky náhrady škody doplniť podľa zmluvy.]": ["In case of theft or serious vandalism damage, contact the police and inform the lessor as soon as possible. Contact details are in the contract. [Damage compensation terms to be added according to the contract.]"],
    "V lete na kúpalisko, v zime na trhy.": ["To the swimming pool in summer, to the markets in winter."],
    "Aby sme vám ukázali bajky v okolí, potrebujeme poznať vašu polohu.": ["To show nearby bikes, we need access to your location."],
    "Povoľte prístup k polohe": ["Allow location access"], "Povoliť polohu": ["Allow location"], "Poloha vypnutá": ["Location is off"],
    "Posuňte mapu inam alebo to skúste neskôr.": ["Move the map to another area or try again later."], "Hľadať podľa adresy": ["Search by address"],
    "Bicykel nájdený": ["Bike found"], "Bicykel sa nenašiel": ["Bike not found"], "Nevidíte číslo?": ["Can't see the number?"],
    "Naskenujte QR kód na bicykli": ["Scan the QR code on the bike"], "Namierte fotoaparát na QR kód na ráme bicykla.": ["Point the camera at the QR code on the bike frame."],
    "Naskenujte QR kód v aplikácii svojej banky alebo zadajte údaje ručne.": ["Scan the QR code in your banking app or enter the details manually."],
    "Naskenujte QR kód na ráme alebo nám napíšte na bajkujvmeste@trnava.sk.": ["Scan the QR code on the frame or email us at bajkujvmeste@trnava.sk."],
    "Kopírovať platobné údaje": ["Copy payment details"], "Nastaviť ako predvolenú": ["Set as default"], "Nastaviť ako predvolenú kartu": ["Set as default card"],
    "Odstrániť kartu": ["Remove card"], "Nie, ponechať": ["No, keep it"], "Jednorazová jazda": ["Single ride"], "Jednorazová platba kartou": ["One-time card payment"],
    "Bankový prevod s QR kódom": ["Bank transfer with QR code"], "Platba za prenájom": ["Rental payment"], "Platba prijatá": ["Payment received"], "Platba prebehla úspešne": ["Payment was successful"],
    "Platba neprebehla": ["Payment failed"], "Banka platbu zamietla a z karty nebola strhnutá žiadna suma. Skúste to znova alebo zvoľte iný spôsob platby.": ["The bank declined the payment and no amount was charged. Try again or choose another payment method."],
    "Platbu kartou spracúva platobná brána [názov doplniť].": ["Card payments are processed by the [provider name to be added] payment gateway."],
    "Po pripísaní platby na účet sa stav zmení na „Zaplatené“. [Lehotu pripísania doplniť.]": ["Once the payment is credited to the account, its status will change to “Paid”. [Add the crediting time frame.]"],
    "Máte nezaplatené platby": ["You have unpaid payments"], "Označiť všetky ako prečítané": ["Mark all as read"], "Neprečítané (": ["Unread ("],
    "Nemáte účet?": ["Don't have an account?"], "Neplatný, vypršaný alebo už použitý odkaz": ["Invalid, expired or already used link"],
    "Odkaz už neplatí": ["The link has expired"], "Požiadať o nový odkaz": ["Request a new link"],
    "Odkaz na obnovenie hesla je neplatný alebo už bol použitý. Požiadajte o nový.": ["The password reset link is invalid or has already been used. Request a new one."],
    "Nové heslo platí hneď. Prihlásili sme vás a ostatné zariadenia sme odhlásili.": ["Your new password is active immediately. You are now logged in and have been logged out of other devices."],
    "Heslo je zmenené": ["Password changed"], "Heslo je zmenené (server používateľa rovno prihlási)": ["Password changed (the server signs the user in automatically)"],
    "Požiadať o ukončenie": ["Request termination"], "Potvrdiť prenájom": ["Confirm rental"], "Náhľad zmluvy": ["Contract preview"],
    "Nájomná zmluva č. [číslo]": ["Rental agreement No. [number]"], "Odovzdávací protokol": ["Handover report"], "Podpísaná": ["Signed (feminine)"], "Podpísaný": ["Signed"],
    "Účinné od: [dátum doplniť]": ["Effective from: [date to be added]"], "Chýba vám dokument?": ["Missing a document?"],
    "Mesto Trnava, Hlavná ulica 1, 917 71 Trnava": ["City of Trnava, Hlavná ulica 1, 917 71 Trnava"],
    "Mestský úrad v Trnave · [otváracie hodiny doplniť]": ["Trnava City Hall · [opening hours to be added]"],
    "Mesto Trnava": ["City of Trnava"], "Hlavná ulica 1": ["Hlavná ulica 1"],
    "Aktuálna poloha": ["Current location"], "Dnes": ["Today"], "Baterka": ["Battery"], "CVC": ["CVC"], "IBAN": ["IBAN"], "MM/RR": ["MM/YY"],
    "Skenovanie QR kódu (fotoaparát sa v ukážke nespúšťa)": ["QR code scanning (camera is not activated in this demo)"],
    "Panel (desktop vľavo, mobil spodný panel)": ["Panel (left on desktop, bottom panel on mobile)"],
    "Mapa: zástupný podklad, polohy značiek sú v mapa.css": ["Map: placeholder background; marker positions are defined in mapa.css"],
    "Formulár: token z odkazu v e-maile si pamätá js/pages/nove-heslo.js": ["Form: the token from the email link is handled by js/pages/nove-heslo.js"],
    "Pre enormný záujem je registrácia dočasne pozastavená.": ["Due to exceptionally high demand, registration is temporarily suspended."],
    "Dáme vám vedieť, keď registráciu obnovíme [návrh funkcie]": ["We will let you know when registration reopens [proposed feature]"],
    "Údaje, ktoré používame pri prenájme a v zmluve.": ["Information used for your rental and contract."],
    "Menší rám – [rozmer doplniť]": ["Smaller frame – [size to be added]"], "Mestský bicykel so zámkom, č. [pridelí sa pri prevzatí]": ["City bike with lock, No. [assigned at handover]"],
    "Bajk s číslom 0090 nepoznáme. Skontrolujte číslo na ráme alebo naskenujte QR kód.": ["We cannot find a bike with number 0090. Check the number on the frame or scan the QR code."],
    "Nájomné 30 € bolo uhradené.": ["The €30 rental fee has been paid."], "Nájomnú zmluvu nájdete v Dokumentoch.": ["You can find the rental agreement in Documents."],
    "Bajk č. 0009 je odomknutý": ["Bike No. 0009 is unlocked"], "Odomyká sa…": ["Unlocking…"], "Odomykanie zámku…": ["Unlocking the lock…"],
    "Bajk č. 0009 ste odomkli o 08:15.": ["You unlocked bike No. 0009 at 08:15."], "Bajk č. 0009 ste zamkli o 08:57.": ["You locked bike No. 0009 at 08:57."],
    "Pred jazdou skontrolujte brzdy, svetlá a pneumatiky.": ["Before riding, check the brakes, lights and tyres."], "Predmet nájmu": ["Rental subject"], "Jednorazová platba kartou": ["One-time card payment"],
    "Nastaviť ako predvolenú kartu": ["Set as default card"], "Platnosť (MM/RR)": ["Expiry date (MM/YY)"], "Platnosť 08/28": ["Expires 08/28"], "Visa •••• 4242": ["Visa •••• 4242"],
    "Zobraziť všetky (": ["Show all ("], "5 dostupných bajkov · 90 m": ["5 available bikes · 90 m"], "5 bajkov": ["5 bikes"],
    "Bajk č. 0009": ["Bike No. 0009"], "Bajk č. 0056": ["Bike No. 0056"], "Bajk č. 0142": ["Bike No. 0142"], "Bajk č. 0271": ["Bike No. 0271"], "Bajk č. 0318": ["Bike No. 0318"],
    "Mestský · 180 m": ["City · 180 m"], "Mestský · 410 m": ["City · 410 m"], "Juniorský · 260 m": ["Junior · 260 m"], "Seniorský · 340 m": ["Senior · 340 m"],
    "Dostupné": ["Available"], "Nedostupné": ["Unavailable"], "Všetky": ["All"], "Všetky (3)": ["All (3)"],
    "Začiatok": ["Start"], "Koniec": ["End"], "Suma": ["Amount"], "VS": ["Payment reference"], "30 € / 365 dní": ["€30 / 365 days"], "30 € za 365 dní": ["€30 for 365 days"],
    "Krok 1 · Výber bajku a obdobia": ["Step 1 · Choose a bike and period"], "Krok 2 · Súhrn a podmienky": ["Step 2 · Summary and terms"], "Krok 3 · Náhľad zmluvy": ["Step 3 · Contract preview"],
    "1 · Potvrdenie parkovania": ["1 · Confirm parking"], "1 · Prehľad platby": ["1 · Payment overview"], "1 · Skenovanie QR kódu (fotoaparát sa v ukážke nespúšťa)": ["1 · Scan QR code (camera is not activated in this demo)"], "2 · Spôsob platby": ["2 · Payment method"], "2 · Zadanie čísla": ["2 · Enter number"], "2 · Úspech": ["2 · Success"], "3 · Potvrdenie": ["3 · Confirmation"], "4 · Odomykanie": ["4 · Unlocking"], "5 · Úspech": ["5 · Success"],
    "30 € za 365 dní": ["€30 for 365 days"], "365 dní": ["365 days"], "323 dní": ["323 days"], "120 m": ["120 m"],
    "Zadajte e-mail": ["Enter email"], "vas@email.sk": ["your@email.com"], "Napr. Hlavná 1": ["e.g. Hlavná 1"],
    "Meno": ["First name"], "Priezvisko": ["Last name"], "E-mail": ["Email"], "Telefón": ["Phone"],
    "Zadajte PSČ v tvare 917 01.": ["Enter the postcode in the format 917 01."], "Zadajte dátum v tvare DD. MM. RRRR.": ["Enter the date in the format DD. MM. YYYY."],
    "Mestský · 120 m": ["City · 120 m"], "Mestský · 180 m": ["City · 180 m"], "Juniorský · 260 m": ["Junior · 260 m"], "Seniorský · 340 m": ["Senior · 340 m"], "Mestský · 410 m": ["City · 410 m"],
    "Mestský · limitovaný počet": ["City · limited availability"], "Seniorský · limitovaný počet": ["Senior · limited availability"],
    "Zobraziť všetky (": ["Show all ("], "5 dostupných bajkov · 90 m": ["5 available bikes · 90 m"],
    "Juniorský bicykel": ["Junior bike"], "Seniorský bicykel": ["Senior bike"],
    "Mestský bicykel č. 0009": ["City bike No. 0009"], "Mestský bicykel č. 0131": ["City bike No. 0131"],
    "Ktorý typ je pre vás?": ["Which type is right for you?"], "Obyvatelia Trnavy nad 18 rokov, študenti SŠ": ["Trnava residents over 18 and secondary school students"],
    "Zmeniť heslo": ["Change password"], "Môj prenájom": ["My rental"], "Detail": ["Details"],
    "Aktívny prenájom": ["Active rental"], "Zobraziť prenájom": ["View rental"], "Zobraziť môj prenájom": ["View my rental"],
    "Všetky (3)": ["All (3)"], "5 bajkov": ["5 bikes"], "Bajk č. 0009": ["Bike No. 0009"],
    "Zoradené podľa vzdialenosti · ukážkové údaje": ["Sorted by distance · sample data"],
    "Zobraziť všetky": ["Show all"], "Dostupný bajk": ["Available bike"], "Prenajatý bajk": ["Rented bike"], "Nedostupný bajk": ["Unavailable bike"],
    "Detail bajku": ["Bike details"], "Detail prenájmu": ["Rental details"], "Detail stanovišťa": ["Station details"],
    "Dôvod predčasného vrátenia": ["Reason for early return"], "Filtre": ["Filters"], "Legenda (mobil)": ["Legend (mobile)"],
    "Krok 1 z 3": ["Step 1 of 3"], "Krok 3 z 3": ["Step 3 of 3"], "Krok 1 · Výber bajku a obdobia": ["Step 1 · Choose a bike and rental period"],
    "Krok 2 · Súhrn a podmienky": ["Step 2 · Summary and terms"], "Krok 3 · Náhľad zmluvy": ["Step 3 · Contract preview"],
    "1 · Potvrdenie parkovania": ["1 · Confirm parking"], "1 · Prehľad platby": ["1 · Payment overview"],
    "1 · Skenovanie QR kódu (fotoaparát sa v ukážke nespúšťa)": ["1 · Scan QR code (camera is not activated in this demo)"],
    "2 · Spôsob platby": ["2 · Payment method"], "2 · Zadanie čísla": ["2 · Enter number"], "2 · Úspech": ["2 · Success"], "3 · Potvrdenie": ["3 · Confirmation"], "4 · Odomykanie": ["4 · Unlocking"], "5 · Úspech": ["5 · Success"],
    "Bajk č. 0009 · do 30. 09. 2027": ["Bike No. 0009 · until 30 Sep 2027"], "Bankový prevod s QR kódom": ["Bank transfer with QR code"],
    "Chyba prihlásenia – zobrazí ju server pri nesprávnom e-maile alebo hesle": ["Login error – displayed by the server when the email or password is incorrect"],
    "Chyba · Bicykel sa nenašiel": ["Error · Bike not found"], "Chyba · Slabé pripojenie": ["Error · Poor connection"], "Chyba · Zamknutie zlyhalo": ["Error · Locking failed"],
    "Dôvod predčasného vrátenia": ["Reason for early return"], "Filtre": ["Filters"], "Heslo je zmenené (server používateľa rovno prihlási)": ["Password changed (the server signs the user in automatically)"],
    "Jana Nováková": ["Jana Nováková"], "Jana Nováková, [adresa pobytu v Trnave]": ["Jana Nováková, [residential address in Trnava]"],
    "Komfortný mestský bicykel na dlhodobý prenájom pre obyvateľov Trnavy s trvalým alebo prechodným pobytom a pre študentov trnavských stredných škôl.": ["A comfortable city bike for long-term rental by Trnava residents with permanent or temporary residence and students of Trnava secondary schools."],
    "Komfortný mestský bicykel so spoľahlivým zámkom – ideálny dopravný prostriedok na krátke vzdialenosti.": ["A comfortable city bike with a reliable lock – ideal for short trips."],
    "Komfortný mestský bicykel so spoľahlivým zámkom – ideálny dopravný prostriedok na krátke vzdialenosti. V lete na kúpalisko, v zime na trhy.": ["A comfortable city bike with a reliable lock – ideal for short trips. Ride to the pool in summer and the markets in winter."],
    "Napíšte nám na bajkujvmeste@trnava.sk alebo nás navštívte v klientskom centre Mestského úradu v Trnave, Hlavná ulica 1.": ["Email us at bajkujvmeste@trnava.sk or visit the customer service centre at Trnava City Hall, Hlavná ulica 1."],
    "Napíšte nám na bajkujvmeste@trnava.sk.": ["Email us at bajkujvmeste@trnava.sk."],
    "Neplatný, vypršaný alebo už použitý odkaz": ["Invalid, expired or already used link"], "Oboznámil/a som sa s návrhom zmluvy.": ["I have read the draft contract."], "Oboznámil/a som sa so": ["I have read the"],
    "Odomknuté": ["Unlocked"], "Odomykám bajk č. 0009…": ["Unlocking bike No. 0009…"],
    "Okrem štandardných mestských bicyklov ponúkame aj limitovaný počet juniorských a seniorských bicyklov.": ["In addition to standard city bikes, we also offer a limited number of junior and senior bikes."],
    "Okrem štandardných mestských bicyklov ponúkame aj limitovaný počet juniorských bicyklov (pre mládež a dospelých nižšieho vzrastu) a seniorských bicyklov (s nižším posedom a prispôsobenými riadidlami).": ["Alongside standard city bikes, we offer a limited number of junior bikes (for teenagers and shorter adults) and senior bikes (with a lower riding position and adapted handlebars)."],
    "Panel (desktop vľavo, mobil spodný panel)": ["Panel (left on desktop, bottom panel on mobile)"], "Mapa: zástupný podklad, polohy značiek sú v mapa.css": ["Map: placeholder background; marker positions are defined in mapa.css"],
    "Platba 30 € v hotovosti alebo kartou": ["Pay €30 in cash or by card"], "Platby za prenájom a ich stav. Ukážkové údaje – zobrazujú všetky tri stavy.": ["Rental payments and their status. Sample data showing all three statuses."],
    "Podpis zmluvy na mieste": ["Sign the contract in person"], "Podpis zmluvy v klientskom centre MsÚ Trnava": ["Sign the contract at Trnava City Hall's customer service centre"],
    "Poloha vypnutá": ["Location is disabled"], "Porovnanie": ["Comparison"], "Potrebujete pomoc? bajkujvmeste@trnava.sk": ["Need help? bajkujvmeste@trnava.sk"],
    "Použite rovnaký e-mail – vašu žiadosť priradíme k účtu. [návrh funkcie]": ["Use the same email – we will link your application to your account. [proposed feature]"],
    "Predvolená karta sa ponúkne pri ďalšej platbe.": ["Your default card will be offered for your next payment."], "Predĺženie prenájmu 10/2027 – 09/2028": ["Rental extension 10/2027 – 09/2028"],
    "Prehľad – Môj účet – Bajkuj v meste": ["Overview – My account – Bajkuj v meste"], "Prejsť do účtu": ["Go to account"], "Prenajímateľ": ["Lessor"],
    "Prenájom 10/2025 – 09/2026": ["Rental 10/2025 – 09/2026"], "Prenájom 10/2026 – 09/2027": ["Rental 10/2026 – 09/2027"],
    "Prenájom [P-2024-0017]": ["Rental [P-2024-0017]"], "Prenájom [P-2025-0042]": ["Rental [P-2025-0042]"], "Prenájom [P-2026-0001]": ["Rental [P-2026-0001]"],
    "Prenájom je potvrdený": ["Rental confirmed"], "Prenájom je zaplatený.": ["The rental has been paid."], "Prenájom na 1 rok – vrátiť sa dá aj skôr": ["One-year rental – early return is possible"],
    "Prenájom platí do 30. 09. 2027.": ["The rental is valid until 30 Sep 2027."], "Prenájom skončí 11. 11. 2027.": ["The rental ends on 11 Nov 2027."], "Prenájom sme zrušili a rezervovaný bajk uvoľnili.": ["We cancelled the rental and released the reserved bike."],
    "Pridajte kartu a ďalšiu platbu vybavíte rýchlejšie.": ["Add a card to make your next payment faster."], "Pridať kartu": ["Add card"], "Prihlasovanie": ["Sign-in details"], "Prihlásenie – Bajkuj v meste": ["Log in – Bajkuj v meste"],
    "Prázdny stav: zobrazí sa namiesto zoznamu, keď nie je uložená žiadna karta": ["Empty state: shown instead of the list when no card is saved"], "QR kód alebo platobné údaje": ["QR code or payment details"],
    "Registrovať záujem o tento bajk": ["Register your interest in this bike"], "Rezervovaný bajk uvoľníme pre ostatných záujemcov. Zrušenie sa nedá vrátiť späť.": ["The reserved bike will be released for other applicants. This cancellation cannot be undone."],
    "Rezervácia je zrušená": ["Reservation cancelled"], "Rezervácia zrušená": ["Reservation cancelled"],
    "Servis bicyklov je v réžii nájomcu – bežné opravy zabezpečuje nájomca. V prípade, že sa Vám s bajkom stane niečo závažné, napíšte nám na bajkujvmeste@trnava.sk a uveďte, o aký problém ide.": ["The renter is responsible for bike maintenance and routine repairs. If something serious happens to your bike, email bajkujvmeste@trnava.sk and describe the problem."],
    "Servis bicyklov je v réžii nájomcu. V prípade krádeže či vandalizmu kontaktujte políciu a čo najskôr informujte prenajímateľa.": ["The renter is responsible for bike maintenance. In case of theft or vandalism, contact the police and inform the lessor as soon as possible."],
    "Skôr": ["Earlier"], "So zámkom v cene": ["Lock included"], "Splatnosť 01. 10. 2025": ["Due 1 Oct 2025"], "Splatnosť 01. 10. 2026": ["Due 1 Oct 2026"], "Splatnosť 30. 09. 2027": ["Due 30 Sep 2027"],
    "Spojenie so zámkom": ["Connection to the lock"], "Späť na prehľad": ["Back to overview"], "Späť na prihlásenie": ["Back to login"], "Späť na úvod": ["Back to home"],
    "Stanovište (číslo = dostupné bajky)": ["Station (number = available bikes)"], "Stav": ["Status"], "Stavy, ktoré určí server: žiadne bajky v okolí, poloha vypnutá": ["Server-defined states: no bikes nearby, location disabled"], "Stiahnuť vzor zmluvy": ["Download contract template"],
    "Súhlasím s": ["I agree to the"], "Súhlasím so Všeobecnými obchodnými podmienkami.": ["I agree to the General Terms and Conditions."], "Súhlasím so spracovaním osobných údajov. *": ["I agree to the processing of my personal data. *"], "Súhlasím so spracovaním údajov. *": ["I agree to the processing of my data. *"],
    "Súhrn a podmienky": ["Summary and terms"], "Súhrn prenájmu": ["Rental summary"], "Typ bicykla uveďte pri registrácii záujmu.": ["Specify the bike type when registering your interest."],
    "Uhraďte ich kartou alebo bankovým prevodom s QR kódom.": ["Pay by card or by bank transfer using the QR code."], "Ukladá sa len typ karty, posledné 4 číslice a platnosť. Celé číslo karty ani CVC neuchovávame.": ["Only the card type, last 4 digits and expiry date are stored. We do not store the full card number or CVC."],
    "Ukončenie (potvrdenie)": ["Termination (confirmation)"], "Ukončiť prenájom": ["End rental"], "Ukončiť prenájom skôr?": ["End the rental early?"], "Uložiť nové heslo": ["Save new password"],
    "Upozornenia k prenájmu, platbám a dokumentom.": ["Notifications about rentals, payments and documents."], "Určené pre": ["Intended for"], "Už máte účet?": ["Already have an account?"], "Už ste registrovali záujem o bajk?": ["Have you already registered your interest in a bike?"],
    "V okolí nie sú žiadne dostupné bajky": ["There are no available bikes nearby"], "V účte uvidíte stav žiadosti, prenájom, platby a dokumenty.": ["In your account, you can see your application status, rental, payments and documents."], "VOP": ["Terms and Conditions"], "Variabilný symbol": ["Payment reference"], "Vaša poloha": ["Your location"],
    "Vaša žiadosť o Žltý bajk bola schválená.": ["Your Yellow Bike application has been approved."], "Vaše údaje spracúvame len na účely prenájmu. Podmienky ochrany osobných údajov.": ["We process your data only for rental purposes. Privacy policy."],
    "Vašu registráciu sme prijali a uložili. Potvrdenie sme poslali na jana.novakova@email.sk. Keď bude bajk pripravený, pošleme vám inštrukcie.": ["We have received and saved your registration. A confirmation was sent to jana.novakova@email.sk. We will send instructions when the bike is ready."],
    "Vek nad 18 rokov (študentov SŠ zastupuje zákonný zástupca)": ["Over 18 (secondary school students are represented by a legal guardian)"], "Vyberte bajk a obdobie": ["Choose a bike and rental period"], "Vyberte dôvod": ["Select a reason"], "Vybrať spôsob platby": ["Choose payment method"],
    "Vyhľadávanie a rýchly filter typu": ["Search and quick type filter"], "Vytvorenie účtu": ["Create account"], "Vytvorenie účtu – Bajkuj v meste": ["Create account – Bajkuj v meste"], "Výška jazdca": ["Rider height"],
    "Zadajte číslo bicykla": ["Enter bike number"], "Zadať číslo bicykla": ["Enter bike number"], "Zamknutie bajku č. 0009": ["Locking bike No. 0009"], "Zamknutý": ["Locked"], "Zamknúť": ["Lock"],
    "Zaregistrujte sa a počkajte na inštrukcie.": ["Register and wait for instructions."], "Zatiaľ nemáte uloženú kartu": ["You don't have a saved card yet"], "Zaujal vás Žltý bajk?": ["Interested in a Yellow Bike?"], "Začiatok prenájmu": ["Rental start"], "Zlyhanie": ["Failure"],
    'Zmena hesla – samostatný formulár, zobrazí ho tlačidlo „Zmeniť heslo"': ["Password change – a separate form shown by the “Change password” button"], "Zmeniť spôsob platby": ["Change payment method"], "Zmluva a potvrdenie": ["Contract and confirmation"], "Zmluva je pripravená": ["The contract is ready"], "Zmluva o nájme bicykla": ["Bike rental agreement"],
    "Zmluva, odovzdávací protokol a obchodné podmienky – na zobrazenie, stiahnutie a tlač.": ["Contract, handover report and terms – available to view, download and print."], "Zmluvu podpíšete priamo na mieste pri prevzatí bajku.": ["You will sign the contract in person when collecting the bike."], "Zmluvu podpíšete priamo na mieste.": ["You will sign the contract in person."],
    "Zmluvu podpíšete priamo na mieste. V prípade študentov stredných škôl, ktorí nemajú 18 rokov, je nájomcom zákonný zástupca.": ["You will sign the contract in person. For secondary school students under 18, the legal guardian is the renter."],
    "Zmluvu podpíšete priamo na mieste. V prípade študentov stredných škôl, ktorí nemajú 18 rokov, je nájomcom zákonný zástupca. Tešíme sa na Vás v pracovných dňoch počas [otváracích hodín – doplniť] klientskeho centra na Mestskom úrade v Trnave.": ["You will sign the contract in person. For secondary school students under 18, the legal guardian is the renter. We look forward to seeing you on weekdays during [opening hours to be added] at the customer service centre of Trnava City Hall."],
    "Ako to funguje": ["How it works"],
    "Ako to funguje?": ["How does it work?"],
    "Bicykle": ["Bikes"], "Cenník": ["Pricing"],
    "Časté otázky": ["FAQ"], "Kontakt": ["Contact"],
    "Prihlásiť sa": ["Log in"], "Registrovať záujem": ["Register your interest"],
    "Registrovať záujem o bajk": ["Register your interest in a bike"],
    "Prihlásenie": ["Log in"], "Odhlásiť sa": ["Log out"],
    "Prehľad": ["Overview"], "Moje prenájmy": ["My rentals"],
    "Prenájmy": ["Rentals"], "Platby": ["Payments"], "Dokumenty": ["Documents"],
    "Notifikácie": ["Notifications"], "Profil": ["Profile"], "Môj účet": ["My account"],
    "Moje žiadosti": ["My applications"], "Späť": ["Back"], "Späť na web": ["Back to website"],
    "Domov": ["Home"], "Detail": ["Details"], "Viac": ["More"], "Všetky": ["All"],
    "Všetky bicykle": ["All bikes"], "Mestský": ["City"], "Juniorský": ["Junior"],
    "Seniorský": ["Senior"], "Mestský bicykel": ["City bike"],
    "Juniorský bicykel": ["Junior bike"], "Seniorský bicykel": ["Senior bike"],
    "Štandardný": ["Standard"], "Štandardné": ["Standard"], "Juniorské": ["Junior"], "Seniorské": ["Senior"],
    "Limitovaný počet": ["Limited availability"], "Dostupný": ["Available"], "Dostupné": ["Available"],
    "Prenajatý": ["Rented"], "Prenajaté": ["Rented"], "Nedostupný": ["Unavailable"], "Nedostupné": ["Unavailable"],
    "Zrušiť": ["Cancel"], "Skúsiť znova": ["Try again"], "Hotovo": ["Done"],
    "Odoslať": ["Send"], "Pokračovať": ["Continue"], "Zobraziť": ["View"],
    "Čítať viac": ["Read more"], "Napísať správu": ["Send a message"], "Nahlásiť problém": ["Report a problem"],
    "Odomknúť": ["Unlock"], "Odomknúť bajk": ["Unlock bike"], "Zamknúť bajk": ["Lock bike"],
    "Skenovať QR kód": ["Scan QR code"], "Skenovať a odomknúť": ["Scan and unlock"],
    "Zobraziť prenájom": ["View rental"], "Zobraziť môj prenájom": ["View my rental"],
    "Vzdialenosť": ["Distance"], "Poloha": ["Location"], "Stanovište": ["Station"], "Stanovištia": ["Stations"],
    "Bajky": ["Bikes"], "Mapa bajkov": ["Bike map"], "Bajky v okolí": ["Nearby bikes"],
    "Zoznam bajkov v okolí": ["List of nearby bikes"], "Moja poloha": ["My location"],
    "Podľa GPS v telefóne.": ["Using your phone's GPS."], "Filtre": ["Filters"], "Vymazať filtre": ["Clear filters"],
    "Zoradiť": ["Sort"], "Zoradené podľa vzdialenosti · ukážkové údaje": ["Sorted by distance · sample data"],
    "Do 500 m": ["Within 500 m"], "Do 1 km": ["Within 1 km"], "Do 2 km": ["Within 2 km"],
    "Legenda": ["Legend"], "Legenda (mobil)": ["Legend (mobile)"], "Dostupný bajk": ["Available bike"],
    "Prenajatý bajk": ["Rented bike"], "Nedostupný bajk": ["Unavailable bike"],
    "Zobraziť na mape": ["Show on map"], "Navigovať k bajku": ["Navigate to bike"],
    "Navigovať na stanovište": ["Navigate to station"], "Zobraziť bajky": ["Show bikes"],
    "Voľné miesta na parkovanie": ["Available parking spaces"], "Všetky (3)": ["All (3)"],
    "Do 500 m": ["Within 500 m"], "Prázdne stanovište": ["Empty station"], "Momentálne bez dostupných bajkov.": ["No bikes currently available."],
    "Viac bajkov na jednom mieste": ["More bikes in one place"], "Priblížením mapy sa rozdelia.": ["Zoom in on the map to separate them."],
    "Žiadne výsledky filtra": ["No filter results"], "Žiadne bajky nezodpovedajú filtru": ["No bikes match the filter"],
    "Skúste zmeniť typ bicykla alebo zväčšiť vzdialenosť.": ["Try changing the bike type or increasing the distance."],
    "Upraviť filtre": ["Edit filters"], "Žiadne bajky v okolí": ["No bikes nearby"],
    "Detail bajku": ["Bike details"], "Detail stanovišťa": ["Station details"], "Cena prenájmu": ["Rental price"],
    "Typ bicykla": ["Bike type"], "Typ": ["Type"], "Veľkosť rámu": ["Frame size"], "Výbava": ["Equipment"],
    "Parametre": ["Specifications"], "Odporúčaná výška jazdca": ["Recommended rider height"],
    "Počet prevodov": ["Number of gears"], "Osvetlenie": ["Lighting"], "Zámok": ["Lock"],
    "Kvalitný zámok v cene": ["Quality lock included"], "Už žiaden ukradnutý bicykel!": ["No more stolen bikes!"],
    "Nosič na tašky či debničku": ["Carrier for bags or a crate"], "Dlhodobý prenájom": ["Long-term rental"],
    "V cene": ["Included"], "Nájomné": ["Rent"], "Suma": ["Amount"], "Spolu na úhradu": ["Total due"],
    "Spôsob platby": ["Payment method"], "Platba": ["Payment"], "Platobná karta": ["Payment card"], "Bankový prevod": ["Bank transfer"],
    "Platobné karty": ["Payment cards"], "Pridať kartu": ["Add card"], "Uložiť kartu": ["Save card"], "Spravovať karty": ["Manage cards"],
    "Meno na karte": ["Name on card"], "Uložené karty": ["Saved cards"], "Predvolená": ["Default"],
    "Prejsť na platbu": ["Proceed to payment"], "Zaplatiť": ["Pay"], "Zaplatiť 30 €": ["Pay €30"],
    "Zaplatené": ["Paid"], "Nezaplatené": ["Unpaid"], "Po splatnosti": ["Overdue"], "Splatnosť": ["Due date"],
    "VS [variabilný symbol]": ["Payment reference"], "Obdobie": ["Period"], "Začiatok": ["Start"], "Koniec": ["End"],
    "Doba nájmu": ["Rental period"], "Aktívny prenájom": ["Active rental"], "Ukončený": ["Completed"], "História": ["History"],
    "Bicykel": ["Bike"], "Bajk": ["Bike"], "Nájomca": ["Renter"], "Meno": ["First name"], "Priezvisko": ["Last name"],
    "Osobné údaje": ["Personal details"], "Adresa": ["Address"], "Adresa pobytu v Trnave": ["Residential address in Trnava"],
    "Ulica a číslo": ["Street and number"], "PSČ": ["Postcode"], "Mesto": ["City"], "Typ pobytu": ["Residence type"],
    "Trvalý pobyt": ["Permanent residence"], "Prechodný pobyt": ["Temporary residence"], "Vyberte možnosť": ["Select an option"],
    "Telefón": ["Phone"], "Dátum narodenia": ["Date of birth"], "E-mail": ["Email"], "Heslo": ["Password"],
    "Nové heslo": ["New password"], "Súčasné heslo": ["Current password"], "Zopakovať heslo": ["Repeat password"],
    "Zopakovať nové heslo": ["Repeat new password"], "Zmeniť heslo": ["Change password"], "Zmena hesla": ["Password change"],
    "Prihlasovací e-mail": ["Login email"], "Uložiť zmeny": ["Save changes"], "Upraviť": ["Edit"],
    "Zabudnuté heslo": ["Forgot password"], "Zabudli ste heslo?": ["Forgot your password?"], "Spomenuli ste si?": ["Remembered your password?"],
    "Vytvoriť účet": ["Create account"], "Vytvoriť účet a sledovať žiadosť": ["Create an account and track your application"],
    "Zadajte e-mail svojho účtu. Pošleme vám odkaz na nastavenie nového hesla.": ["Enter your account email. We will send you a link to set a new password."],
    "Poslať odkaz": ["Send link"], "Aspoň 8 znakov vrátane čísla.": ["At least 8 characters, including a number."],
    "Zapamätať si ma": ["Remember me"], "Zapamätať": ["Remember"],
    "Váš Žltý bajk na jednom mieste": ["Your Yellow Bike in one place"], "Stav vašej žiadosti o bajk": ["Your bike application status"],
    "Prenájom, platby a QR platobné údaje": ["Rental, payments and QR payment details"],
    "Zmluva, odovzdávací protokol a VOP na stiahnutie": ["Contract, handover report and terms available for download"],
    "Upozornenia na splatnosť a novinky": ["Payment reminders and news"], "Potrebujete pomoc?": ["Need help?"],
    "Môj profil": ["My profile"], "Údaje, ktoré používame pri prenájme a v zmluve.": ["Details used for your rental and contract."],
    "Údaje, ktoré používame pri prenájme a v zmluve": ["Details used for your rental and contract"],
    "Podmienky nájmu": ["Rental terms"], "Podmienky nájmu a všeobecné informácie": ["Rental terms and general information"],
    "Všetko, čo potrebujete vedieť pred prenájmom Žltého bajku.": ["Everything you need to know before renting a Yellow Bike."],
    "Záväzné sú podmienky uvedené v zmluve a vo Všeobecných obchodných podmienkach.": ["The terms stated in the contract and the General Terms and Conditions are binding."],
    "Prejsť na časť": ["Go to section"], "Obsah": ["Contents"], "Dokumenty na stiahnutie": ["Documents to download"],
    "Ochrana osobných údajov": ["Privacy policy"], "Všeobecné obchodné podmienky": ["General Terms and Conditions"],
    "Vzor nájomnej zmluvy": ["Rental agreement template"], "Vzor preberacieho protokolu": ["Handover report template"],
    "Plné znenie podmienok nájdete v dokumentoch nižšie. Pred podpisom zmluvy si ich prosím prečítajte.": ["The full terms are available in the documents below. Please read them before signing the contract."],
    "Máte otázku k podmienkam?": ["Have a question about the terms?"], "Napíšte nám": ["Write to us"],
    "Projekt": ["Project"], "Sociálne siete": ["Social media"], "Mesto Trnava": ["City of Trnava"],
    "Copyright © 2003 - 2026 Mesto Trnava. Všetky práva vyhradené.": ["Copyright © 2003–2026 City of Trnava. All rights reserved."],
    "Komfortný mestský bicykel na dlhodobý prenájom pre obyvateľov mesta Trnava a študentov trnavských stredných škôl.": ["A comfortable city bike for long-term rental by Trnava residents and students of Trnava secondary schools."],
    "Praktický mestský bicykel na celý rok len za 30 €": ["A practical city bike for the whole year for just €30"],
    "Žltý bajk · mestský prenájom v Trnave": ["Yellow Bike · city bike rental in Trnava"], "Žltý bajk · Trnava": ["Yellow Bike · Trnava"],
    "Prenájom na 365 dní": ["365-day rental"], "na 365 dní": ["for 365 days"], "Celý rok": ["All year round"], "celý rok": ["all year round"],
    "celý rok, aj v zime": ["all year round, even in winter"], "za prenájom na 365 dní": ["for a 365-day rental"],
    "Žltý bajk – komfortný mestský bicykel na dlhodobý prenájom pre obyvateľov mesta Trnava s trvalým alebo prechodným pobytom a pre študentov trnavských stredných škôl.": ["Yellow Bike is a comfortable city bike for long-term rental by Trnava residents with permanent or temporary residence and students of Trnava secondary schools."],
    "Žltý bajk máte vždy po ruke!": ["Your Yellow Bike is always within reach!"], "Od registrácie k vlastnému bajku": ["From registration to your own bike"],
    "Prenájom na počkanie": ["Get your rental underway"], "Zaujal vás Žltý bajk? Zaregistrujte sa a počkajte na inštrukcie.": ["Interested in a Yellow Bike? Register and wait for further instructions."],
    "Podpis zmluvy": ["Signing the contract"], "Platba": ["Payment"], "Podpora": ["Support"],
    "Naše bicykle": ["Our bikes"], "Vyberte si bajk, ktorý vám sedí": ["Choose the bike that suits you"],
    "Výhody": ["Benefits"], "Aké sú výhody Žltého bajku?": ["What are the benefits of the Yellow Bike?"],
    "Aktuality": ["News"], "Novinky z projektu": ["Project news"], "Všetky aktuality": ["All news"], "Q&A": ["Q&A"],
    "Nenašli ste odpoveď? Napíšte nám na bajkujvmeste@trnava.sk.": ["Didn't find an answer? Email us at bajkujvmeste@trnava.sk."],
    "Čo ak sa mi bajk pokazí?": ["What if my bike breaks down?"], "Kedy a kam si môžem prísť po bajk?": ["When and where can I collect my bike?"],
    "Koľko Žltý bajk stojí a ako zaplatím za prenájom?": ["How much does a Yellow Bike cost and how do I pay?"],
    "Na aké obdobie sa bajk prenajíma?": ["How long is the rental period?"], "Môžem vrátiť bajk aj skôr?": ["Can I return the bike early?"],
    "Čo robiť v prípade, že mi bajk niekto ukradne?": ["What should I do if my bike is stolen?"],
    "Kontaktný formulár": ["Contact form"], "Potrebujete s niečím poradiť?": ["Need some advice?"],
    "Alebo by ste radi získali viac info o projekte? Ozvite sa nám!": ["Would you like to learn more about the project? Get in touch!"],
    "Napíšte nám – odpovieme čo najskôr.": ["Send us a message – we'll reply as soon as possible."], "Klientske centrum": ["Customer service centre"],
    "Správa": ["Message"], "Max. 1 000 znakov": ["Max. 1,000 characters"], "Súhlasím so spracovaním osobných údajov.": ["I agree to the processing of my personal data."],
    "Registrácia záujmu": ["Expression of interest"], "Registrácia záujmu o Žltý bajk": ["Register your interest in a Yellow Bike"],
    "Krok 1": ["Step 1"], "Krok 2": ["Step 2"], "Krok 3": ["Step 3"], "Kontrola a odoslanie": ["Review and submit"],
    "Kto bude nájomcom?": ["Who will be the renter?"], "Preferovaný typ bicykla": ["Preferred bike type"], "Súhlasy": ["Consents"],
    "Pokračovať na kontrolu": ["Continue to review"], "Vybraný bicykel": ["Selected bike"], "Čo bude nasledovať": ["What happens next"],
    "Vašu žiadosť uložíme a potvrdenie pošleme e-mailom.": ["We will save your application and email you a confirmation."],
    "Počkajte na inštrukcie – ozveme sa, keď bude bajk pripravený.": ["Wait for instructions – we will contact you when the bike is ready."],
    "Zmluvu podpíšete a 30 € zaplatíte priamo na mieste.": ["You will sign the contract and pay €30 in person."],
    "Ďakujeme za záujem o Žltý bajk!": ["Thank you for your interest in the Yellow Bike!"], "Číslo žiadosti": ["Application number"], "Dátum odoslania": ["Submission date"], "Čaká na spracovanie": ["Pending processing"],
    "Registrácia je dočasne pozastavená": ["Registration is temporarily suspended"], "Upozorniť ma": ["Notify me"], "Kontaktovať nás": ["Contact us"],
    "Dobrý deň, Jana": ["Hello, Jana"], "Tu je prehľad vášho prenájmu Žltého bajku.": ["Here is an overview of your Yellow Bike rental."],
    "Moje údaje": ["My details"], "Rýchle akcie": ["Quick actions"], "Posledné notifikácie": ["Recent notifications"], "Posledná platba": ["Latest payment"], "Všetky platby": ["All payments"],
    "Zostáva": ["Remaining"], "dní zostáva": ["days remaining"], "Prenájom": ["Rental"], "Nový prenájom": ["New rental"], "Detail prenájmu": ["Rental details"], "Môj prenájom": ["My rental"],
    "Bajk je zamknutý": ["The bike is locked"], "Bajk je odomknutý": ["The bike is unlocked"], "Zamknuté": ["Locked"], "Úspech": ["Success"], "Chyba": ["Error"],
    "Slabé pripojenie": ["Poor connection"], "Chyba · Slabé pripojenie": ["Error · Poor connection"], "Zavrieť": ["Close"],
    "Nepodarilo sa spojiť so zámkom. Skontrolujte internet a Bluetooth v telefóne a skúste to znova.": ["Could not connect to the lock. Check your phone's internet and Bluetooth connections and try again."],
    "Pred zamknutím skontrolujte, že je bajk správne zaparkovaný.": ["Before locking, make sure the bike is parked correctly."],
    "Bajk stojí v stojane alebo na povolenom mieste.": ["The bike is in a rack or an authorised parking area."], "Neprekáža chodcom ani autám.": ["It does not obstruct pedestrians or cars."], "Strmeň zámku je zatlačený až na doraz.": ["The lock shackle is fully pushed in."],
    "Ďakujeme, že parkujete ohľaduplne.": ["Thank you for parking considerately."], "Miesto": ["Place"], "Trvanie jazdy": ["Ride duration"], "Zamknutie zlyhalo": ["Locking failed"],
    "Zámok sa nepodarilo zavrieť. Skontrolujte, či je strmeň zatlačený na doraz a či v kolese nič neprekáža.": ["The lock could not be closed. Check that the shackle is fully inserted and that nothing is obstructing the wheel."],
    "Bajk zatiaľ nie je zamknutý": ["The bike is not locked yet"], "Kým sa zamknutie nepodarí, zostáva bajk vo vašej zodpovednosti.": ["You remain responsible for the bike until it is successfully locked."],
    "Prihlásenie sa nepodarilo": ["Login failed"], "Nesprávny e-mail alebo heslo. Skúste to znova alebo si obnovte heslo.": ["Incorrect email or password. Try again or reset your password."],
    "Kartu sme uložili.": ["Card saved."], "Bez platieb": ["No payments"], "Príjemca": ["Recipient"], "Vypršal": ["Expired"], "Vypršala": ["Expired"], "Vytlačiť": ["Print"],
    "Prevzatý": ["Collected"], "Mestský bicykel č. 0009": ["City bike No. 0009"], "Mestský bicykel č. 0131": ["City bike No. 0131"],
    "Mestský · 120 m": ["City · 120 m"], "Mestský · 180 m": ["City · 180 m"], "Juniorský · 260 m": ["Junior · 260 m"], "Seniorský · 340 m": ["Senior · 340 m"], "Mestský · 410 m": ["City · 410 m"],
    "Všetko": ["Everything"], "Všetky (3)": ["All (3)"], "Aktuálna poloha": ["Current location"], "Zobraziť všetky (": ["Show all ("],
    "Môžete ho odomknúť.": ["You can unlock it."], "Práve ho používa iný nájomca.": ["It is currently being used by another renter."], "V servise alebo mimo prevádzky.": ["Under maintenance or out of service."], "Číslo ukazuje počet dostupných bajkov.": ["The number indicates the bikes available."],
    "Zaujal vás Žltý bajk? Zaregistrujte sa a počkajte na inštrukcie. Zmluvu podpíšete priamo na mieste.": ["Interested in a Yellow Bike? Register and wait for instructions. You will sign the contract in person."],
    "Študentov stredných škôl mladších ako 18 rokov zastupuje zákonný zástupca.": ["Secondary school students under 18 must be represented by a legal guardian."],
    "Som obyvateľ/ka Trnavy starší/ia ako 18 rokov": ["I am a Trnava resident over 18"],
    "Som zákonný zástupca študenta trnavskej strednej školy": ["I am the legal guardian of a Trnava secondary school student"],
    "Som zákonný zástupca študenta SŠ": ["I am the legal guardian of a secondary school student"],
    "Prenájom je určený obyvateľom s trvalým alebo prechodným pobytom v Trnave.": ["The rental is intended for residents with permanent or temporary residence in Trnava."],
    "Vašu registráciu sme prijali a uložili.": ["We have received and saved your registration."], "Čaká na spracovanie": ["Awaiting processing"], "Schválená": ["Approved"],
    "Všetky platby": ["All payments"], "Predĺženie prenájmu": ["Rental extension"], "Nájom": ["Rent"], "Zobraziť všetky": ["Show all"],
    "Mestský bicykel na celý rok len za 30 €": ["A city bike for the whole year for just €30"], "Celý rok len za 30 €": ["A whole year for just €30"],
    "Mestský bicykel so spoľahlivým zámkom je ideálnym dopravným prostriedkom na krátke vzdialenosti.": ["A city bike with a reliable lock is ideal for short trips."],
    "Štýlové a praktické bicykle od mesta sú určené každému, kto má v Trnave trvalý alebo prechodný pobyt a je starší než 18 rokov.": ["Stylish, practical city bikes are available to anyone over 18 with permanent or temporary residence in Trnava."],
    "Neobmedzené jazdenie 24/7, aj v zime": ["Unlimited riding 24/7, even in winter"], "Platba v hotovosti alebo kartou": ["Pay by cash or card"],
    "Komfortný mestský bicykel so spoľahlivým zámkom – ideálny na krátke vzdialenosti.": ["A comfortable city bike with a reliable lock – ideal for short distances."],
    "Pre mládež a dospelých nižšieho vzrastu.": ["For teenagers and shorter adults."], "S nižším posedom a prispôsobenými riadidlami.": ["With a lower riding position and adapted handlebars."],
    "Nižší posed, ľahké nasadanie": ["Lower riding position, easy mounting"], "Nosič na tašky či debničku": ["Carrier for bags or a crate"],
    "Podpis zmluvy priamo na mieste": ["Sign the contract in person"], "Podpis zmluvy v klientskom centre Mestského úradu v Trnave": ["Sign the contract at Trnava City Hall's customer service centre"],
    "Trvalý alebo prechodný pobyt v Trnave": ["Permanent or temporary residence in Trnava"], "Vek nad 18 rokov – študentov stredných škôl zastupuje zákonný zástupca": ["Over 18 – secondary school students are represented by a legal guardian"],
    "Zámok, nosič na tašky či debničku": ["Lock and carrier for bags or a crate"], "Neviete si vybrať?": ["Not sure which one to choose?"],
    "Napíšte nám na bajkujvmeste@trnava.sk a poradíme vám s výberom.": ["Email us at bajkujvmeste@trnava.sk and we will help you choose."],
    "Dátum": ["Date"], "Názov stanovišťa": ["Station name"], "Všetky bicykle": ["All bikes"], "Mestský bicykel": ["City bike"],
    "Chyba · Zamknutie zlyhalo": ["Error · Locking failed"], "Môj profil – Môj účet – Bajkuj v meste": ["My profile – My account – Bajkuj v meste"],
    "Mapa bajkov – Bajkuj v meste": ["Bike map – Bajkuj v meste"], "Mestský bicykel – Bajkuj v meste": ["City bike – Bajkuj v meste"],
    "Zabudnuté heslo – Bajkuj v meste": ["Forgot password – Bajkuj v meste"], "Podmienky nájmu a všeobecné informácie – Bajkuj v meste": ["Rental terms and general information – Bajkuj v meste"],
    "Zamknúť bajk – Bajkuj v meste": ["Lock bike – Bajkuj v meste"], "Môj profil": ["My profile"], "Krok 2 z 3": ["Step 2 of 3"],
    "Zrušiť rezerváciu": ["Cancel reservation"], "Zrušiť rezerváciu?": ["Cancel reservation?"], "Áno, zrušiť rezerváciu": ["Yes, cancel the reservation"],
    "Zvoľte si nové heslo k svojmu účtu Bajkuj v meste.": ["Choose a new password for your Bajkuj v meste account."],
    "Zostaňte pri bicykli. Zvyčajne to trvá niekoľko sekúnd.": ["Stay with the bike. This usually takes a few seconds."],
    "Zobrazené 3 typy bicyklov": ["3 bike types displayed"], "Zobraziť celú Trnavu": ["Show all of Trnava"], "Zobraziť obchodné podmienky": ["View terms and conditions"], "Zobraziť zmluvu": ["View contract"],
    "Zoznam bajkov v okolí": ["List of nearby bikes"], "Zrušenie rezervácie – potvrdenie (len nezaplatený prenájom)": ["Cancel reservation – confirmation (unpaid rentals only)"],
    "Zámok, nosič": ["Lock, carrier"], "Čo bude ďalej": ["What happens next"], "Čo potrebujete k prenájmu": ["What you need to rent a bike"], "Číslo bicykla": ["Bike number"], "Číslo karty": ["Card number"], "Číslo platby": ["Payment number"], "Číslo prenájmu": ["Rental number"],
    "Ďakujeme za záujem o Žltý bajk. V súčasnosti je pre enormný záujem registrácia dočasne pozastavená.": ["Thank you for your interest in the Yellow Bike. Due to exceptionally high demand, registration is temporarily suspended."],
    "Ďalšie bicykle": ["More bikes"], "Ďalší krok je platba 30 €. Zmluvu podpíšete pri prevzatí bajku.": ["The next step is payment of €30. You will sign the contract when collecting the bike."],
    "Štandardne": ["Standard"], "Štandardné mestské bicykle a limitovaný počet juniorských (pre mládež a dospelých nižšieho vzrastu) a seniorských bicyklov (s nižším posedom).": ["Standard city bikes, plus a limited number of junior bikes (for teenagers and shorter adults) and senior bikes (with a lower riding position)."],
    "Štandardné mestské bicykle a limitovaný počet juniorských a seniorských bicyklov.": ["Standard city bikes and a limited number of junior and senior bikes."],
    "Štandardný mestský": ["Standard city"], "Štandardný mestský bicykel": ["Standard city bike"], "Štvormiestne číslo nájdete na štítku na ráme, napr. TRNAVA 0009.": ["You can find the four-digit number on the frame label, e.g. TRNAVA 0009."],
    "Šťastnú cestu! Po skončení jazdy bajk zamknite v aplikácii.": ["Have a safe ride! Lock the bike in the app when you finish."], "Žiadosť [Z-2026-0001]": ["Application [Z-2026-0001]"], "Žiadosť schválená": ["Application approved"], "Žltý bajk prenajímame na jeden rok.": ["The Yellow Bike is rented for one year."], "Žltých bajkov v uliciach Trnavy": ["Yellow Bikes on the streets of Trnava"],
    "Všeobecnými obchodnými podmienkami": ["the General Terms and Conditions"], "Podmienky ochrany osobných údajov": ["Privacy policy"], "Zámok, nosič": ["Lock, carrier"],
    "Za prenájom môžete zaplatiť v hotovosti alebo platobnou kartou. Cena za nájom je 30 € na 365 dní.": ["You can pay for the rental in cash or by payment card. The rental costs €30 for 365 days."],
    "Údaje karty spracúva platobná brána [názov doplniť].": ["Card details are processed by the [provider name to be added] payment gateway."], "Úspech": ["Success"], "Platné": ["Valid"], "Zlyhanie": ["Failure"], "Visa": ["Visa"],
    "Všeobecnými obchodnými podmienkami": ["the General Terms and Conditions"], "alebo": ["or"], "bajkov v Trnave": ["bikes in Trnava"], "· hotovosť alebo karta": ["· cash or card"],
    "Zámok, nižší posed": ["Lock, lower riding position"], "Zámok, nižší posed, ľahké nasadanie": ["Lock, lower riding position, easy mounting"], "Zámok, menší rám": ["Lock, smaller frame"], "Zámok, menší rám – [rozmer doplniť]": ["Lock, smaller frame – [size to be added]"], "Zámok, nosič na tašky či debničku": ["Lock, carrier for bags or a crate"],
    "Zatiaľ nemáte uloženú kartu.": ["You don't have a saved card yet."], "Zatiaľ nemáte žiadne dokumenty.": ["You don't have any documents yet."], "Zatiaľ nemáte žiadne platby.": ["You don't have any payments yet."], "Zatiaľ nemáte žiadne žiadosti.": ["You don't have any applications yet."], "Zatiaľ nemáte žiadne notifikácie.": ["You don't have any notifications yet."], "Zatiaľ nemáte prenájom bajku.": ["You don't have a bike rental yet."], "Zatiaľ nemáte prenájom bajku.": ["You don't have a bike rental yet."], "Zatiaľ žiadna história.": ["No history yet."], "Nemáte žiadny nezaplatený prenájom.": ["You have no unpaid rentals."], "Bez prenájmu": ["No rental"], "Bez platieb": ["No payments"], "Doplňte v profile": ["Complete your profile"],
    "Zmeny sme uložili.": ["Your changes have been saved."], "Zmenu sa nepodarilo uložiť": ["Could not save the change"], "Heslo sme zmenili. Ostatné zariadenia sme odhlásili.": ["Your password has been changed. Other devices have been logged out."],
    "Karta je nastavená ako predvolená.": ["The card is now set as default."], "Kartu sa nepodarilo uložiť": ["Could not save the card"], "Kartu sme odstránili.": ["The card has been removed."], "Kartu sme uložili.": ["The card has been saved."], "Naozaj odstrániť kartu": ["Really remove card"], "Možnosti karty": ["Card options"],
    "Nemáte aktívny prenájom": ["You don't have an active rental"], "Zamknúť môžete len bajk z aktívneho prenájmu.": ["You can only lock a bike from an active rental."], "Odomknúť môžete len bajk z aktívneho a zaplateného prenájmu.": ["You can only unlock a bike from an active, paid rental."], "Prejsť na prehľad": ["Go to overview"], "Späť na prenájom": ["Back to rental"], "Zatiaľ nemáte žiadne notifikácie.": ["You don't have any notifications yet."],
    "O ukončenie ste požiadali. Ozveme sa vám a dohodneme vrátenie bajku.": ["You have requested termination. We will contact you to arrange the bike return."], "Prenájom sa nepodarilo vytvoriť": ["Could not create the rental"], "Prenájom už máte": ["You already have a rental"], "Tento prenájom je už zaplatený.": ["This rental has already been paid."], "Už máte otvorený prenájom": ["You already have an open rental"], "Rezervácia vypršala, pretože nebola zaplatená do": ["The reservation expired because it was not paid by"],
    "Prístup k polohe je zakázaný. Povoľte ho v nastaveniach prehliadača a skúste to znova.": ["Location access is denied. Allow it in your browser settings and try again."], "Tento prehliadač nepodporuje zisťovanie polohy.": ["This browser does not support geolocation."], "Polohu sa nepodarilo zistiť": ["Could not determine your location"], "Polohu sa nepodarilo zistiť. Skúste to znova.": ["Could not determine your location. Try again."], "Vašu polohu sa nepodarilo zistiť. Skontrolujte, či máte zapnuté GPS, a skúste to znova.": ["Could not determine your location. Make sure GPS is enabled and try again."], "Zisťovanie polohy trvalo príliš dlho. Skúste to znova.": ["Location request timed out. Try again."], "Skúste to znova.": ["Please try again."], "Skopírované": ["Copied"], "Skontrolujte e-mail": ["Check your email"], "Silné heslo": ["Strong password"], "Stredné heslo": ["Medium password"], "Slabé heslo": ["Weak password"], "Veľmi silné heslo": ["Very strong password"],
    "Platnosť vypršala": ["Expired"], "Mimo stanovišťa": ["Away from station"], "Bajk sa pridelí": ["A bike will be assigned"], "Bajk č. ": ["Bike No. "], "Zamknutie bajku č. ": ["Locking bike No. "], "Odomykám bajk č. ": ["Unlocking bike No. "], "Dobrý deň, ": ["Hello, "], "Zaplatiť ": ["Pay "], "Zaplatiť – ": ["Pay – "], "Prenájom ": ["Rental "], "Prenájom platí do ": ["Rental valid until "], "Prenájom skončí ": ["Rental ends "], "Príjemca: ": ["Recipient: "], "Fotografia ": ["Photo "], "Zaplatené ": ["Paid "], "Splatnosť ": ["Due date "], "Stanovište ": ["Station "], "VS ": ["Payment reference "], "Predvolená · ": ["Default · "], "Vašu registráciu sme prijali a uložili. Keď bude bajk pripravený, pošleme vám inštrukcie na ": ["We have received and saved your registration. We will send instructions when the bike is ready to "],
    "Zobrazený 1 typ bicykla": ["1 bike type displayed"], "Zoradené podľa vzdialenosti": ["Sorted by distance"], "deň zostáva": ["day remaining"], "dni zostávajú": ["days remaining"], "dní zostáva": ["days remaining"],
    "Registrácia záujmu o Žltý bajk – Bajkuj v meste": ["Register your interest in a Yellow Bike – Bajkuj v meste"],
    "Štýlové a praktické bicykle od mesta sú určené každému, kto má v Trnave trvalý alebo prechodný pobyt a je starší než 18 rokov. Prenajať si ich môžu aj študenti trnavských stredných škôl prostredníctvom svojich zákonných zástupcov.": ["Stylish and practical city bikes are available to anyone over 18 with permanent or temporary residence in Trnava. Students of Trnava secondary schools can also rent them through their legal guardians."],
    "Ďakujeme za záujem o Žltý bajk. V súčasnosti je pre enormný záujem registrácia dočasne pozastavená.": ["Thank you for your interest in the Yellow Bike. Due to exceptionally high demand, registration is temporarily suspended."],
    "Zobraziť celú Trnavu": ["Show all of Trnava"], "Zobraziť obchodné podmienky": ["View terms and conditions"], "Zobraziť zmluvu": ["View contract"],
    "Predvolená karta sa ponúkne pri ďalšej platbe.": ["Your default card will be offered for your next payment."], "Už máte otvorený prenájom": ["You already have an open rental"],
    "Zostaňte pri bicykli. Zvyčajne to trvá niekoľko sekúnd.": ["Stay with the bike. This usually takes a few seconds."],
    "Predmet nájmu": ["Rental subject"], "Všeobecnými obchodnými podmienkami": ["the General Terms and Conditions"], "Čo bude ďalej": ["What happens next"], "Čo potrebujete k prenájmu": ["What you need to rent a bike"],
    "Žltý bajk prenajímame na jeden rok.": ["The Yellow Bike is rented for one year."], "Žiadosť schválená": ["Application approved"],
    "[Dôvod 1 – doplniť]": ["[Reason 1 – to be added]"], "[Dôvod 2 – doplniť]": ["[Reason 2 – to be added]"], "[Dôvod 3 – doplniť]": ["[Reason 3 – to be added]"],
    "[Facebook – odkaz doplniť]": ["[Facebook – link to be added]"], "[Instagram – odkaz doplniť]": ["[Instagram – link to be added]"], "[Odpoveď doplniť]": ["[Answer to be added]"],
    "[Plné znenie zmluvy doplní mesto]": ["[The city will add the full contract text]"], "[QR kód vygeneruje systém]": ["[QR code will be generated by the system]"], "[návrh – zatiaľ nedostupné]": ["[Proposed – not available yet]"],
    "[Názov stanovišťa]": ["[Station name]"], "[adresa alebo stanovište]": ["[Address or station]"], "[adresa pobytu]": ["[Residential address]"], "[adresa podľa GPS]": ["[Address based on GPS]"], "[adresa, kde je bajk zamknutý]": ["[Address where the bike is locked]"], "[adresa]": ["[Address]"],
    "[cena doplniť]": ["[Price to be added]"], "[doplniť]": ["[To be added]"], "[dátum splatnosti]": ["[Due date]"], "[názov stanovišťa]": ["[Station name]"], "[názov účtu príjemcu]": ["[Recipient account name]"], "[počet]": ["[Number]"], "[trvanie]": ["[Duration]"], "[variabilný symbol]": ["[Payment reference]"], "[vzdialenosť]": ["[Distance]"], "[číslo platby]": ["[Payment number]"], "[číslo zmluvy]": ["[Contract number]"],
    "pred 2 h": ["2 hours ago"], "pred 3 h": ["3 hours ago"], "č. 0009 · Mestský": ["No. 0009 · City"], "DOCX · 23 kB": ["DOCX · 23 kB"], "DOCX · 28 kB · platné od roku 2024": ["DOCX · 28 kB · valid from 2024"], "PDF · 01. 10. 2026": ["PDF · 1 Oct 2026"], "PDF · [veľkosť]": ["PDF · [file size]"], "PDF · podpísaná 01. 10. 2026": ["PDF · signed 1 Oct 2026"], "PDF · účinné od [dátum]": ["PDF · effective from [date]"], "RTF · 72 kB": ["RTF · 72 kB"],
    "365 dní, od 12. 11. 2026 do 11. 11. 2027": ["365 days, from 12 Nov 2026 to 11 Nov 2027"], "Mestský bicykel · odoslaná 18. 09. 2026": ["City bike · submitted 18 Sep 2026"],
    "Číslo platby": ["Payment number"], "Číslo prenájmu": ["Rental number"], "Visa": ["Visa"],
    "Prejsť na platby": ["Go to payments"], "Späť na platbu": ["Back to payment"], "Stiahnuť": ["Download"], "Platnosť": ["Expiry"], "Žiadosť o ukončenie": ["Termination request"], "Údaje sa nepodarilo načítať": ["Could not load the data"], "Ďakujeme": ["Thank you"],
    "Zamknutý": ["Locked"], "Odomknutý": ["Unlocked"], "Zamknuté": ["Locked"], "Odomknuté": ["Unlocked"],
    "Platby za prenájom a ich stav.": ["Rental payments and their status."], "Žltý mestský bicykel s predným nosičom a košíkom.": ["Yellow city bike with a front carrier and basket."], "Dva žlté bicykle s košíkmi zaparkované na chodníku pri bielej stene.": ["Two yellow bikes with baskets parked on a pavement beside a white wall."], "Oranžový bicykel s prepravkou opretý o zábradlie pri kanáli.": ["Orange bike with a crate leaning against a canal railing."], "Rad farebných bicyklov s košíkmi, vpredu žltý.": ["A row of colourful bikes with baskets, with a yellow one in front."], "Rad žltých bicyklov na chodníku pod stromami.": ["A row of yellow bikes on a pavement under trees."], "Červený a žltý bicykel s kovovými košíkmi v stojane.": ["Red and yellow bikes with metal baskets in a bike rack."], "Červený bicykel s nízkym rámom opretý o stenu domu.": ["Red bike with a low frame leaning against a house wall."], "Čierny klasický bicykel pri tyrkysových dverách.": ["Black classic bike beside a turquoise door."],
    "Lock and carrier for bags or a crate": ["Lock and carrier for bags or a crate"],
    "č. [číslo zmluvy]": ["No. [contract number]"],
    "Bajkuj v meste – Žltý bajk · Trnava, úvodná stránka": ["Bajkuj v meste – Yellow Bike · Trnava, home page"],
    "Hlavná navigácia": ["Main navigation"], "Otvoriť menu": ["Open menu"], "Mobilná navigácia": ["Mobile navigation"], "Navigácia účtu": ["Account navigation"], "Navigácia účtu (mobil)": ["Account navigation (mobile)"],
    "Mladá žena a muž jazdia na žltých mestských bicykloch s nosičom po dláždenej ulici v historickom centre Trnavy.": ["A young woman and man ride yellow city bikes with carriers along a cobbled street in Trnava's historic centre."],
    "Rad zaparkovaných žltých mestských bicyklov s prednými nosičmi na námestí pred historickou budovou v Trnave.": ["A row of parked yellow city bikes with front carriers in a square in front of a historic building in Trnava."],
    "Žltý mestský bicykel s predným nosičom a košíkom zaparkovaný pri historickej budove.": ["A yellow city bike with a front carrier and basket parked beside a historic building."],
    "Stojan so žltými mestskými bicyklami a lavička so zeleňou v centre Trnavy.": ["A rack of yellow city bikes and a bench with greenery in central Trnava."],
    "Detail – Mestský bicykel": ["Details – City bike"], "Detail – Juniorský bicykel": ["Details – Junior bike"], "Detail – Seniorský bicykel": ["Details – Senior bike"],
    "Napr. Jana Nováková": ["e.g. Jane Smith"], "Napr. Hlavná 1": ["e.g. Hlavná 1"],
    "Priebeh registrácie": ["Registration progress"], "Registrácia záujmu – osobné údaje": ["Expression of interest – personal details"], "Súhrn registrácie": ["Registration summary"],
    "Zavrieť a prejsť na prehľad": ["Close and go to overview"], "Zavrieť a späť na web": ["Close and return to website"], "Zavrieť detail": ["Close details"], "Zavrieť filtre": ["Close filters"], "Zavrieť legendu": ["Close legend"],
    "Hľadať ulicu alebo stanovište": ["Search for a street or station"], "Filtrovať notifikácie": ["Filter notifications"], "Filtrovať podľa typu": ["Filter by type"],
    "Stanovište [Názov stanovišťa], 5 dostupných bajkov": ["Station [Station name], 5 available bikes"], "Stanovište [Názov stanovišťa], 2 dostupné bajky": ["Station [Station name], 2 available bikes"], "Stanovište [Názov stanovišťa], 0 dostupných bajkov": ["Station [Station name], 0 available bikes"],
    "Stiahnuť – Všeobecné obchodné podmienky (DOCX)": ["Download – General Terms and Conditions (DOCX)"], "Zobraziť – Podmienky ochrany osobných údajov (dokument zatiaľ nie je k dispozícii)": ["View – Privacy policy (document not yet available)"], "Stiahnuť – Podmienky ochrany osobných údajov (dokument zatiaľ nie je k dispozícii)": ["Download – Privacy policy (document not yet available)"], "Vytlačiť – Podmienky ochrany osobných údajov (dokument zatiaľ nie je k dispozícii)": ["Print – Privacy policy (document not yet available)"], "Stiahnuť – Vzor nájomnej zmluvy (RTF)": ["Download – Rental agreement template (RTF)"], "Stiahnuť – Vzor preberacieho protokolu (DOCX)": ["Download – Handover report template (DOCX)"],
    "Zavrieť a prejsť na prehľad": ["Close and go to overview"], "Zavrieť a späť na web": ["Close and return to website"], "Zavrieť a prejsť na prehľad": ["Close and go to overview"],
    "Zavrieť a späť na web": ["Close and return to website"], "Zavrieť a prejsť na prehľad": ["Close and go to overview"],
    "Nastavenie nového hesla k účtu Bajkuj v meste.": ["Set a new password for your Bajkuj v meste account."],
    "Vytvorte si účet Bajkuj v meste a sledujte stav žiadosti, prenájom, platby a dokumenty.": ["Create a Bajkuj v meste account to track your application, rental, payments and documents."],
    "Prihláste sa do svojho účtu Bajkuj v meste.": ["Log in to your Bajkuj v meste account."],
    "Obnovenie zabudnutého hesla k účtu Bajkuj v meste.": ["Reset your Bajkuj v meste account password."],
    "Odomknutie Žltého bajku naskenovaním QR kódu alebo zadaním čísla bicykla.": ["Unlock a Yellow Bike by scanning its QR code or entering the bike number."],
    "Platba za prenájom Žltého bajku kartou alebo bankovým prevodom s QR kódom.": ["Pay for your Yellow Bike rental by card or bank transfer using a QR code."],
    "Pridanie platobnej karty a správa uložených kariet. Ukladajú sa len posledné 4 číslice.": ["Add a payment card and manage saved cards. Only the last 4 digits are stored."],
    "Platby za prenájom Žltého bajku, ich stav a uložené platobné karty.": ["Yellow Bike rental payments, their status and saved payment cards."],
    "Rezervácia Žltého bajku: výber bicykla a obdobia, súhrn, náhľad zmluvy a potvrdenie.": ["Yellow Bike reservation: choose a bike and period, review the summary and contract, and confirm."],
    "Nájomná zmluva, odovzdávací protokol a obchodné podmienky na zobrazenie, stiahnutie a tlač.": ["Rental agreement, handover report and terms available to view, download and print."],
    "Upozornenia k prenájmu Žltého bajku, platbám a dokumentom.": ["Notifications about Yellow Bike rentals, payments and documents."],
    "Aktívny prenájom Žltého bajku a história prenájmov.": ["Active Yellow Bike rental and rental history."],
    "Prehľad vášho prenájmu Žltého bajku: prenájom, platby, údaje, žiadosti a notifikácie.": ["Overview of your Yellow Bike rental: rental details, payments, personal information, applications and notifications."],
    "Katalóg bicyklov Žltý bajk: mestský, juniorský a seniorský bicykel na prenájom v Trnave za 30 € na 365 dní.": ["Yellow Bike catalogue: city, junior and senior bikes for rent in Trnava for €30 per 365 days."],
    "Detail bicykla Žltý bajk: výbava, parametre a podmienky prenájmu. 30 € na 365 dní.": ["Yellow Bike details: equipment, specifications and rental terms. €30 for 365 days."],
    "Zamknutie Žltého bajku po skončení jazdy a kontrola parkovania.": ["Lock your Yellow Bike after the ride and check the parking position."],
    "Aktívny prenájom Žltého bajku: zostávajúce dni, stav zámku, predĺženie a ukončenie prenájmu.": ["Active Yellow Bike rental: days remaining, lock status, rental extension and termination."],
    "Nastavenie nového hesla k účtu Bajkuj v meste.": ["Set a new password for your Bajkuj v meste account."],
    "Zaregistrujte záujem o prenájom Žltého bajku v Trnave. Zmluvu podpíšete priamo na mieste.": ["Register your interest in renting a Yellow Bike in Trnava. You will sign the contract in person."],
    "Podmienky nájmu Žltého bajku v Trnave: kto si môže bajk prenajať, cena a platba, doba nájmu, servis, krádež a predčasné vrátenie.": ["Yellow Bike rental terms in Trnava: eligibility, price and payment, rental period, maintenance, theft and early return."],
    "Zavrieť detail": ["Close details"], "Zavrieť filtre": ["Close filters"], "Zavrieť legendu": ["Close legend"],
    "Náhľad fotoaparátu – zástupný rámik": ["Camera preview – placeholder frame"], "QR kód na platbu – zástupný obrázok": ["Payment QR code – placeholder image"],
    "Jana Nováková": ["Jana Nováková"], "Žltý bajk": ["Yellow Bike"],
    "Napíšte nám, s čím potrebujete poradiť…": ["Tell us what you need help with…"], "História prenájmov": ["Rental history"], "Bajkuj v meste – môj účet": ["Bajkuj v meste – my account"], "Platby za prenájom": ["Rental payments"], "Nájomná zmluva č. [číslo]": ["Rental agreement No. [number]"], "Odovzdávací protokol": ["Handover report"],
    "Bajk č. 0009, Mestský, dostupný": ["Bike No. 0009, City, available"], "Bajk č. 0142, Mestský, dostupný": ["Bike No. 0142, City, available"], "Bajk č. 0271, Juniorský, dostupný": ["Bike No. 0271, Junior, available"], "Bajk č. 0318, Seniorský, prenajatý": ["Bike No. 0318, Senior, rented"], "Bajk č. 0056, Mestský, nedostupný": ["Bike No. 0056, City, unavailable"],
    "dostupný": ["available"], "prenajatý": ["rented"], "nedostupný": ["unavailable"],
    "Čaká na platbu": ["Pending payment"], "Zrušený": ["Cancelled"], "Vypršal": ["Expired"], "Čaká na pripísanie": ["Awaiting credit"], "Zrušená": ["Cancelled"], "Vrátené": ["Refunded"],
    "Nepodarilo sa spojiť so serverom. Skontrolujte pripojenie na internet.": ["Could not connect to the server. Check your internet connection."], "Mimo stanovišťa": ["Away from station"],
    "Zadajte e-mail v tvare meno@domena.sk.": ["Enter an email address in the format name@domain.com."],
    "Dátum nemôže byť v minulosti.": ["The date cannot be in the past."], "Heslo musí mať aspoň 8 znakov vrátane čísla.": ["The password must contain at least 8 characters, including a number."], "Heslá sa nezhodujú.": ["Passwords do not match."], "Na pokračovanie je potrebný váš súhlas.": ["Your consent is required to continue."], "Niečo sa pokazilo. Skúste to o chvíľu znova.": ["Something went wrong. Please try again in a moment."], "Niečo sa pokazilo. Skúste to znova.": ["Something went wrong. Please try again."], "Platnosť karty už vypršala.": ["The card has expired."], "Skúste stránku načítať znova.": ["Try reloading the page."], "Toto pole je povinné.": ["This field is required."], "Vyberte jednu z možností.": ["Select one of the options."], "Zadajte platnosť v tvare MM/RR.": ["Enter the expiry date in MM/YY format."], "Zadajte telefónne číslo v tvare +421 900 000 000.": ["Enter a phone number in the format +421 900 000 000."], "Číslo karty nie je úplné.": ["The card number is incomplete."], "Moja žiadosť": ["My application"], "práve teraz": ["just now"],
    // --- Aktuality (News cards) ---
    "15. október 2026": ["October 15, 2026"],
    "Nové stojany a rozšírenie staníc v centre": ["New bike racks and station expansion in the city center"],
    "Pridali sme ďalšie parkovacie miesta pre zdieľané bicykle na frekventovaných uliciach, aby ste mali bicykel vždy po ruke.": ["We have added more parking spots for shared bicycles on busy streets so you always have a bike close at hand."],
    "28. september 2026": ["September 28, 2026"],
    "Jesenná jazda mestom: najobľúbenejšie trasy": ["Autumn ride through the city: most popular routes"],
    "Pozrite si prehľad najvyťaženejších cyklotrás v Trnave a objavte miesta, kam sa na žltom bicykli dostanete najrýchlejšie.": ["Check out the busiest cycle paths in Trnava and discover the places you can reach fastest on a yellow bike."],
    "10. september 2026": ["September 10, 2026"],
    "Ako bezpečne a ohľaduplne jazdiť v pešej zóne": ["How to ride safely and considerately in the pedestrian zone"],
    "Pripomíname základné pravidlá pohybu na zdieľaných bicykloch v historickom centre, aby bola jazda príjemná pre všetkých.": ["A reminder of the basic rules for riding shared bicycles in the historic center to keep the ride pleasant for everyone."],

    // --- FAQ odpovede ---
    "Termín a miesto prevzatia si dohodnete e-mailom po schválení žiadosti. Bajky sa odovzdávajú v pracovných dňoch na dohodnutom mieste v Trnave.": ["You will arrange the pick-up time and location via email once your application is approved. Bikes are handed over on working days at the agreed location in Trnava."],
    "Štandardná doba prenájmu Žltého bajku v Trnave je 1 rok (365 dní) za poplatok 30 €.": ["The standard rental period for Trnava's Yellow Bike is 1 year (365 days) for a fee of €30."],
    "Áno, bajk môžete vrátiť kedykoľvek pred uplynutím dohodnutej doby. Stačí nás vopred kontaktovať na bajkujvmeste@trnava.sk a dohodnúť si termín odovzdania.": ["Yes, you can return the bike at any time before the agreed period expires. Simply contact us in advance at bajkujvmeste@trnava.sk to arrange a handover time."],
    "Krádež je potrebné bezodkladne nahlásiť polícii a následne nás kontaktovať na bajkujvmeste@trnava.sk s priloženým policajným záznamom.": ["The theft must be reported immediately to the police, and then you need to contact us at bajkujvmeste@trnava.sk with the attached police report."],
  };

  // English is the authored source language. This table is keyed by English;
  // Slovak aliases support legacy strings emitted by page scripts.
  var translations = Object.create(null);
  Object.keys(sourceAliases).forEach(function (slovak) {
    var pair = sourceAliases[slovak];
    if (!translations[pair[0]]) translations[pair[0]] = [slovak];
  });
  translations["Lock and carrier for bags or a crate"] = ["Zámok, nosič na tašky či debničku"];

  var attributeNames = ["placeholder", "title", "aria-label", "alt", "content"];
  var originalText = new WeakMap();
  var renderedText = new WeakMap();
  var originalAttributes = new WeakMap();
  var renderedAttributes = new WeakMap();
  var currentLanguage = "en";
  var observer;

  function translate(value, lang) {
    var source = String(value || "");
    var key = source.replace(/\s+/g, " ").trim();
    if (!key) return source;
    var leading = source.match(/^\s*/)[0];
    var trailing = source.match(/\s*$/)[0];
    var slovakEntry = sourceAliases[key];
    var englishEntry = translations[key];
    var translated = source;

    if (lang === "en") {
      if (slovakEntry) translated = slovakEntry[0];
    } else if (lang === "sk") {
      if (englishEntry) translated = englishEntry[0];
      else if (slovakEntry) translated = key;
    }

    var dynamicPatterns = [
      [/^Zamknutie bajku č\.\s*(.+)$/i, ["Locking bike No. $1"]],
      [/^Bajk č\.\s*(.+?),\s*(Mestský|Juniorský|Seniorský),\s*(dostupný|prenajatý|nedostupný)$/i, ["Bike No. $1, $2, $3", true]],
      [/^Bajk č\.\s*(.+?)\s+je už zamknutý\.?$/i, ["Bike No. $1 is already locked."]],
      [/^Bajk č\.\s*(.+?)\s+je odomknutý\.?$/i, ["Bike No. $1 is unlocked."]],
      [/^Bajk č\.\s*(.+?)\s+nie je priradený k vášmu prenájmu\. Váš bajk má číslo\s*(.+?)\s*[–-] nájdete ho na štítku na ráme\.?$/i, ["Bike No. $1 is not assigned to your rental. Your bike number is $2 – you can find it on the frame label."]],
      [/^Už máte otvorený prenájom\s*(.+?)\. Nový si môžete vytvoriť po jeho skončení\.?$/i, ["You already have an open rental $1. You can create a new one after it ends."]],
      [/^Možnosti karty\s*(.+?)\s+končiacej na\s*(.+)$/i, ["Card options for $1 ending in $2"]],
      [/^(.+?)\s+· zaplaťte do\s*(.+)$/i, ["$1 · pay by $2"]],
      [/^zaplaťte do\s*(.+)$/i, ["pay by $1"]],
      [/^Zobraziť –\s*(.+)$/i, ["View – $1", true]],
      [/^Stiahnuť –\s*(.+)$/i, ["Download – $1", true]],
      [/^Vytlačiť –\s*(.+)$/i, ["Print – $1", true]],
      [/^Zaplatiť –\s*(.+)$/i, ["Pay – $1", true]],
      [/^Dobrý deň,\s*(.*)$/i, ["Hello, "]],
      [/^Zaplatiť\s+(.+)$/i, ["Pay "]],
      [/^Zaplatiť –\s*(.+)$/i, ["Pay – "]],
      [/^(\d+)\s+dní, od\s*(.+?)\s+do\s*(.+)$/i, ["$1 days, from $2 to $3", true]],
      [/^(.+?)\s+so zámkom, č\. \[pridelí sa pri prevzatí\]$/i, ["$1 with a lock, No. [assigned at handover]", true]],
      [/^(.+?)\s+· odoslaná\s*(.+)$/i, ["$1 · submitted $2", true]],
      [/^Bajk č\.\s*(.+?)\s+· do\s*(.+)$/i, ["Bike No. $1 · until $2", true]],
      [/^Prenájom\s+(.+?)\s+sme zrušili a rezervovaný bajk uvoľnili\.$/i, ["We cancelled rental $1 and released the reserved bike.", true]],
      [/^Rezervácia vypršala, pretože nebola zaplatená do\s*(.+?)\.?$/i, ["The reservation expired because it was not paid by $1.", true]],
      [/^Prenájom platí do\s*(.+)$/i, ["Rental valid until "]],
      [/^Prenájom skončí\s*(.+)$/i, ["Rental ends "]],
      [/^Prenájom\s+(.+)$/i, ["Rental "]],
      [/^Bajk č\.\s*(.+)$/i, ["Bike No. "]],
      [/^Zamknutie bajku č\.\s*(.+)$/i, ["Locking bike No. "]],
      [/^Odomykám bajk č\.\s*(.+)$/i, ["Unlocking bike No. "]],
      [/^Príjemca:\s*(.+)$/i, ["Recipient: "]],
      [/^Fotografia\s*(.+)$/i, ["Photo "]],
      [/^Zaplatené\s+(.+)$/i, ["Paid "]],
      [/^Splatnosť\s+(.+)$/i, ["Due date "]],
      [/^Stanovište\s+(.+)$/i, ["Station "]],
      [/^Zadajte\s+(\d+)\s+číslice\.$/i, ["Enter $1 digits."]],
      [/^Platnosť\s+(.+)$/i, ["Expiry "]],
      [/^VS\s+(.+)$/i, ["Payment reference "]],
      [/^Predvolená ·\s*(.+)$/i, ["Default · "]],
      [/^Zobrazené\s+(\d+).+$/i, ["$1 bike types displayed"]],
      [/^Zobrazených\s+(\d+).+$/i, ["$1 bike types displayed"]],
      [/^Zobrazený\s+(\d+).+$/i, ["$1 bike type displayed"]]
    ];
    for (var p = 0; p < dynamicPatterns.length; p++) {
      var dynamicMatch = key.match(dynamicPatterns[p][0]);
      if (dynamicMatch) {
        if (lang === "en") {
          var template = dynamicPatterns[p][1][0];
          translated = template.indexOf("$") !== -1
            ? template.replace(/\$(\d+)/g, function (_, index) {
                var captured = dynamicMatch[Number(index)] || "";
                return dynamicPatterns[p][1][1] ? translate(captured, lang) : captured;
              })
            : template + (dynamicPatterns[p][1][1] ? translate(dynamicMatch[1], lang) : dynamicMatch[1]);
        } else translated = source;
        return leading + translated + trailing;
      }
    }

    var match = key.match(/^(\d+)\s+(dostupný bajk|dostupné bajky|dostupných bajkov)$/i);
    if (match) {
      var availableCount = Number(match[1]);
      if (lang === "en") translated = availableCount + (availableCount === 1 ? " available bike" : " available bikes");
      else translated = key;
    }
    match = key.match(/^(\d+)\s+(bajk|bajky|bajkov)$/i);
    if (match) {
      var n = Number(match[1]);
      if (lang === "en") translated = n + (n === 1 ? " bike" : " bikes");
      else translated = key;
    }
    match = key.match(/^(\d+)\s+(dní zostáva)$/i);
    if (match) {
      if (lang === "en") translated = match[1] + " days remaining";
      else translated = key;
    }
    return leading + translated + trailing;
  }

  function rememberAttributes(el) {
    if (!originalAttributes.has(el)) originalAttributes.set(el, {});
    if (!renderedAttributes.has(el)) renderedAttributes.set(el, {});
    var values = originalAttributes.get(el);
    var rendered = renderedAttributes.get(el);
    attributeNames.forEach(function (name) {
      if (!el.hasAttribute(name)) return;
      var current = el.getAttribute(name);
      if (!Object.prototype.hasOwnProperty.call(values, name) ||
          (Object.prototype.hasOwnProperty.call(rendered, name) && current !== rendered[name])) {
        values[name] = current;
      }
      var next = translate(values[name], currentLanguage);
      if (current !== next) el.setAttribute(name, next);
      rendered[name] = next;
    });
  }

  function translateTextNode(node) {
    if (!originalText.has(node)) originalText.set(node, node.nodeValue);
    else if (renderedText.has(node) && node.nodeValue !== renderedText.get(node)) originalText.set(node, node.nodeValue);
    var next = translate(originalText.get(node), currentLanguage);
    if (node.nodeValue !== next) node.nodeValue = next;
    renderedText.set(node, next);
  }

  function translateTree(root) {
    if (!root) return;
    if (root.nodeType === Node.TEXT_NODE) {
      translateTextNode(root);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
    if (root.nodeType === Node.ELEMENT_NODE) rememberAttributes(root);
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(translateTextNode);
    if (root.querySelectorAll) root.querySelectorAll("*").forEach(rememberAttributes);
  }

  function addSwitcher() {
    var siteHeader = document.querySelector(".site-header__inner");
    var appTopbar = document.querySelector(".app-topbar");
    var authBrand = document.querySelector(".auth-brand");
    var authTopbar = document.querySelector(".auth-topbar");
    var hosts = [];
    if (siteHeader) hosts.push(siteHeader);
    else if (appTopbar) hosts.push(appTopbar);
    else if (document.querySelector(".flow-header")) hosts.push(document.querySelector(".flow-header"));
    if (authBrand) hosts.push(authBrand);
    if (authTopbar) hosts.push(authTopbar);
    if (!hosts.length) hosts = [document.body];

    hosts.forEach(function (host) {
      if (host.querySelector(":scope > .language-switcher")) return;
      var wrap = document.createElement("label");
      wrap.className = "language-switcher";
      wrap.setAttribute("aria-label", "Language");
      var select = document.createElement("select");
      select.className = "language-switcher__select";
      select.setAttribute("aria-label", "Select language");
      [["en", "EN"], ["sk", "SK"]].forEach(function (item) {
        var option = document.createElement("option");
        option.value = item[0]; option.textContent = item[1];
        select.appendChild(option);
      });
      select.value = currentLanguage;
      select.addEventListener("change", function () { setLanguage(select.value); });
      wrap.appendChild(select);

      var logo = host.querySelector(":scope > .logo");
      var menuButton = host.querySelector(":scope > .site-header__menu-btn");
      if (logo && host.classList.contains("auth-brand")) logo.insertAdjacentElement("afterend", wrap);
      else if (menuButton) host.insertBefore(wrap, menuButton);
      else host.appendChild(wrap);
    });
  }

  function setLanguage(lang) {
    if (["en", "sk"].indexOf(lang) === -1) lang = "en";
    currentLanguage = lang;
    try { localStorage.setItem("bajkuj-language", lang); } catch (e) { /* storage may be disabled */ }
    document.documentElement.lang = lang;
    translateTree(document.head);
    translateTree(document.body);
    document.querySelectorAll(".language-switcher__select").forEach(function (select) { select.value = lang; });
    document.dispatchEvent(new CustomEvent("bajkuj:languagechange", { detail: { language: lang } }));
  }

  function init() {
    try {
      var saved = localStorage.getItem("bajkuj-language");
      currentLanguage = saved && ["en", "sk"].indexOf(saved) !== -1 ? saved : "en";
    } catch (e) { currentLanguage = "en"; }
    addSwitcher();
    translateTree(document.head);
    translateTree(document.body);
    document.documentElement.lang = currentLanguage;
    document.querySelectorAll(".language-switcher__select").forEach(function (select) { select.value = currentLanguage; });
    observer = new MutationObserver(function (records) {
      records.forEach(function (record) {
        if (record.type === "childList") record.addedNodes.forEach(translateTree);
        else if (record.type === "characterData") translateTextNode(record.target);
        else if (record.type === "attributes") rememberAttributes(record.target);
      });
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: attributeNames
    });
  }

  window.BajkujI18n = { setLanguage: setLanguage, getLanguage: function () { return currentLanguage; }, t: function (value) { return translate(value, currentLanguage); } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
