"""Uložené platobné karty (karty.html) a výber karty pri platbe (platba.html).

Na server nikdy nechodí celé číslo karty ani CVC – len typ, posledné 4 číslice,
platnosť a meno (pozri CardIn v app/schemas.py).

Keď sa zapojí Stripe, pridanie karty bude vyzerať takto:
  1. front zobrazí formulár Stripe Elements (číslo karty ide priamo do Stripe),
  2. Stripe vráti ID karty (pm_...), front ho pošle ako payment_method_id,
  3. server si typ, posledné číslice a platnosť zistí zo Stripe podľa toho ID
     (nie z údajov od frontu) a uloží provider = "stripe".
Do vtedy beží testovací režim (provider = "dev").
"""

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.deps import DB, CurrentUser
from app.models import PaymentCard, User
from app.schemas import CardIn, CardOut

router = APIRouter(prefix="/me/cards", tags=["Platobné karty"])

MAX_CARDS = 5  # viac kariet bežný používateľ nepotrebuje; chráni aj pred zahltením databázy


def get_own_card(db: Session, user: User, card_id: int) -> PaymentCard:
    """Karta podľa ID, ale len ak patrí prihlásenému používateľovi; inak 404."""
    card = db.get(PaymentCard, card_id)
    if not card or card.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Karta neexistuje.")
    return card


def _user_cards(db: Session, user: User) -> list[PaymentCard]:
    """Karty používateľa: predvolená prvá, potom od najnovšej."""
    query = (
        select(PaymentCard)
        .where(PaymentCard.user_id == user.id)
        .order_by(PaymentCard.is_default.desc(), PaymentCard.created_at.desc(), PaymentCard.id.desc())
    )
    return list(db.scalars(query))


def _make_default(db: Session, user: User, card: PaymentCard) -> None:
    """Nastaví kartu ako predvolenú; ostatným karte používateľa to zruší."""
    db.execute(update(PaymentCard).where(PaymentCard.user_id == user.id).values(is_default=False))
    card.is_default = True


@router.get("", response_model=list[CardOut])
def list_cards(user: CurrentUser, db: DB) -> list[PaymentCard]:
    """Zoznam uložených kariet (karty.html, výber karty na platba.html)."""
    return _user_cards(db, user)


@router.post("", response_model=CardOut, status_code=status.HTTP_201_CREATED)
def add_card(data: CardIn, user: CurrentUser, db: DB) -> PaymentCard:
    """Uloží kartu. Prvá karta sa stane predvolenou automaticky.

    409, ak už má používateľ MAX_CARDS kariet alebo rovnakú kartu (typ, číslice, platnosť).
    """
    cards = _user_cards(db, user)
    if len(cards) >= MAX_CARDS:
        raise HTTPException(status.HTTP_409_CONFLICT, f"Uložiť môžete najviac {MAX_CARDS} kariet. Niektorú najprv odstráňte.")
    same = (data.brand, data.last4, data.exp_month, data.exp_year)
    if any((c.brand, c.last4, c.exp_month, c.exp_year) == same for c in cards):
        raise HTTPException(status.HTTP_409_CONFLICT, "Túto kartu už máte uloženú.")

    card = PaymentCard(
        user_id=user.id,
        brand=data.brand,
        last4=data.last4,
        exp_month=data.exp_month,
        exp_year=data.exp_year,
        holder_name=data.holder_name.strip(),
        # Bez Stripe ide o testovací režim; s ním by údaje vyššie prišli zo Stripe (pozri docstring)
        provider="stripe" if data.payment_method_id else "dev",
        provider_ref=data.payment_method_id,
    )
    db.add(card)
    db.flush()  # karta dostane ID ešte pred nastavením predvolenej
    if data.make_default or not cards:
        _make_default(db, user, card)
    db.commit()
    return card


@router.post("/{card_id}/default", response_model=CardOut)
def set_default(card_id: int, user: CurrentUser, db: DB) -> PaymentCard:
    """„Nastaviť ako predvolenú" v menu karty."""
    card = get_own_card(db, user, card_id)
    _make_default(db, user, card)
    db.commit()
    return card


@router.delete("/{card_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_card(card_id: int, user: CurrentUser, db: DB) -> None:
    """Odstráni kartu. Ak bola predvolená, predvolenou sa stane najnovšia zo zvyšných.

    Staršie platby touto kartou ostanú – majú vlastný popis karty (Payment.card_label).
    """
    card = get_own_card(db, user, card_id)
    was_default = card.is_default
    db.delete(card)
    db.flush()
    if was_default:
        remaining = _user_cards(db, user)
        if remaining:
            _make_default(db, user, remaining[0])
    db.commit()
