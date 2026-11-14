"""Dokumenty k prenájmu (dokumenty.html): nájomná zmluva a odovzdávací protokol.

Dokument sa neukladá – vždy sa poskladá z aktuálnych údajov prenájmu ako HTML stránka
pripravená na tlač. „Stiahnuť ako PDF" urobí prehliadač cez Tlačiť → Uložiť ako PDF.

Právne texty sú zatiaľ zástupné ([...]) – doplní ich prevádzkovateľ. Všetky údaje
od používateľa idú cez html.escape, aby sa z mena nedal spraviť kúsok stránky (XSS).
"""

from dataclasses import dataclass
from datetime import date, datetime
from html import escape

from app import clock
from app.models import BikeType, Rental, RentalStatus

TYPE_NAMES = {BikeType.MESTSKY: "Mestský bicykel", BikeType.JUNIORSKY: "Juniorský bicykel",
              BikeType.SENIORSKY: "Seniorský bicykel"}

# Zmluva existuje len pri prenájme, ktorý bol zaplatený (aj keď už skončil)
CONTRACT_STATUSES = (RentalStatus.ACTIVE, RentalStatus.END_REQUESTED, RentalStatus.ENDED)


@dataclass
class Document:
    """Jedna položka v zozname dokumentov."""

    id: str  # napr. „zmluva-12" – podľa neho sa dokument otvorí
    kind: str  # contract | handover | terms
    title: str
    date: date
    status: str  # text štítka vpravo: Podpísaná, Podpísaný, Platné
    url: str  # kde sa dokument otvorí


def _d(value: date | datetime) -> str:
    """Dátum v slovenskom tvare: 01. 10. 2026."""
    if isinstance(value, datetime):
        value = clock.to_local(value).date()
    return f"{value:%d. %m. %Y}"


def documents_for(rentals: list[Rental]) -> list[Document]:
    """Zoznam dokumentov používateľa: ku každému zaplatenému prenájmu zmluva, po prevzatí
    bajku aj protokol; navrch obchodné podmienky, ktoré platia pre všetkých."""
    docs = [Document("podmienky", "terms", "Všeobecné obchodné podmienky", clock.today(), "Platné",
                     "/pages/podmienky.html")]
    for rental in rentals:
        if rental.status not in CONTRACT_STATUSES:
            continue
        docs.append(Document(f"zmluva-{rental.id}", "contract", f"Nájomná zmluva č. {rental.code}",
                             clock.to_local(rental.created_at).date(), "Podpísaná",
                             f"/api/me/documents/zmluva-{rental.id}"))
        if rental.handed_over_at:
            docs.append(Document(f"protokol-{rental.id}", "handover", f"Odovzdávací protokol k {rental.code}",
                                 clock.to_local(rental.handed_over_at).date(), "Podpísaný",
                                 f"/api/me/documents/protokol-{rental.id}"))
    return docs


def _page(title: str, body: str) -> str:
    """Spoločná HTML kostra dokumentu s jednoduchým štýlom na obrazovku aj tlač."""
    return f"""<!doctype html>
<html lang="sk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(title)}</title>
<style>
  body {{ font: 15px/1.55 system-ui, sans-serif; color: #111; max-width: 720px; margin: 40px auto; padding: 0 20px; }}
  h1 {{ font-size: 24px; margin-bottom: 4px; }}
  h2 {{ font-size: 16px; margin-top: 28px; }}
  .muted {{ color: #555; }}
  table {{ border-collapse: collapse; width: 100%; }}
  td {{ padding: 6px 0; border-bottom: 1px solid #ddd; vertical-align: top; }}
  td:first-child {{ color: #555; width: 40%; }}
  .signatures {{ display: flex; gap: 40px; margin-top: 48px; }}
  .signatures div {{ flex: 1; border-top: 1px solid #111; padding-top: 6px; }}
  @media print {{ body {{ margin: 0; }} }}
</style>
</head>
<body>
{body}
</body>
</html>"""


def _rows(rows: list[tuple[str, str]]) -> str:
    """Tabuľka „popis – hodnota"; hodnoty sa escapujú."""
    return "<table>" + "".join(f"<tr><td>{escape(k)}</td><td>{escape(v)}</td></tr>" for k, v in rows) + "</table>"


def _tenant_rows(rental: Rental) -> list[tuple[str, str]]:
    user = rental.user
    address = ", ".join(part for part in (user.street, user.postal_code, user.city) if part) or "—"
    return [
        ("Meno a priezvisko", f"{user.first_name} {user.last_name}"),
        ("Dátum narodenia", _d(user.birth_date) if user.birth_date else "—"),
        ("Adresa", address),
        ("E-mail", user.email),
        ("Telefón", user.phone),
    ]


def contract_html(rental: Rental) -> str:
    """Nájomná zmluva – údaje prenájmu, nájomcu a bajku."""
    title = f"Nájomná zmluva č. {rental.code}"
    price = f"{rental.price_cents / 100:.2f}".replace(".", ",") + " €"
    body = f"""
<h1>{escape(title)}</h1>
<p class="muted">Uzavretá elektronicky {_d(rental.created_at)}</p>

<h2>Prenajímateľ</h2>
<p>[Názov prevádzkovateľa, sídlo, IČO – doplniť]</p>

<h2>Nájomca</h2>
{_rows(_tenant_rows(rental))}

<h2>Predmet nájmu</h2>
{_rows([
    ("Bicykel", f"č. {rental.bike_number or '—'} · {TYPE_NAMES[rental.bike_type]}"),
    ("Obdobie nájmu", f"{_d(rental.start_date)} – {_d(rental.end_date)}"),
    ("Nájomné", price),
    ("Variabilný symbol", rental.variable_symbol),
])}

<h2>Podmienky</h2>
<p>[Text zmluvy – práva a povinnosti nájomcu a prenajímateľa, zodpovednosť za škodu,
ukončenie nájmu – doplní prevádzkovateľ.]</p>
<p>Súčasťou zmluvy sú Všeobecné obchodné podmienky, s ktorými nájomca vyjadril súhlas pri rezervácii.</p>
"""
    return _page(title, body)


def handover_html(rental: Rental) -> str:
    """Odovzdávací protokol – kedy a ktorý bajk nájomca prevzal."""
    title = f"Odovzdávací protokol k {rental.code}"
    handed = clock.to_local(rental.handed_over_at)
    body = f"""
<h1>{escape(title)}</h1>
<p class="muted">Bajk prevzatý {handed:%d. %m. %Y o %H:%M}</p>

<h2>Nájomca</h2>
{_rows(_tenant_rows(rental)[:1] + _tenant_rows(rental)[3:4])}

<h2>Odovzdaný bicykel</h2>
{_rows([
    ("Číslo bicykla", rental.bike_number or "—"),
    ("Typ", TYPE_NAMES[rental.bike_type]),
    ("Prevzatie", "prvým odomknutím v aplikácii"),
    ("Stav pri odovzdaní", "[Popis stavu – doplní prevádzkovateľ]"),
])}

<div class="signatures"><div>Prenajímateľ</div><div>Nájomca</div></div>
"""
    return _page(title, body)
