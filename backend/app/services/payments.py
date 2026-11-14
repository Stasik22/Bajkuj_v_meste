"""Platby za prenájom.

Karta: zatiaľ beží „dev" režim – platba je hneď zaplatená, aby sa dal vyskúšať celý
proces. Pre ostrú prevádzku sem patrí Stripe:
  1. vytvoriť Stripe Checkout Session / PaymentIntent a vrátiť jej URL,
  2. potvrdenie prijať cez webhook a až vtedy zavolať mark_paid().
  Čísla kariet NIKDY neposielajte na tento server – zadávajú sa priamo do Stripe.

Bankový prevod: vznikne čakajúca platba s variabilným symbolom. Keď peniaze prídu,
administrátor ju v /admin → Platby označí ako zaplatenú (akcia „Označiť ako zaplatené").

Funkcie tu necommitujú – o uložení rozhoduje endpoint, ktorý ich zavolal.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app import clock
from app.models import (
    BikeStatus,
    NotificationCategory,
    Payment,
    PaymentCard,
    PaymentMethod,
    PaymentStatus,
    Rental,
    RentalStatus,
)
from app.services.notify import notify


def pending_transfer(db: Session, rental: Rental) -> Payment | None:
    """Bankový prevod k prenájmu, ktorý ešte čaká na peniaze (ak existuje)."""
    return db.scalar(
        select(Payment).where(
            Payment.rental_id == rental.id,
            Payment.method == PaymentMethod.TRANSFER,
            Payment.status == PaymentStatus.PENDING,
        )
    )


def pay_by_card(db: Session, rental: Rental, card: PaymentCard | None = None) -> Payment:
    """Platba kartou – v testovacom režime („dev") je hneď zaplatená.

    card = uložená karta, ktorou sa platí (None = karta zadaná priamo pri platbe).
    So Stripe by sa tu uloženej karte (card.provider_ref) poslala platba „off-session".
    """
    payment = Payment(
        user_id=rental.user_id,
        rental_id=rental.id,
        amount_cents=rental.price_cents,
        method=PaymentMethod.CARD,
        provider="dev",
        card_label=card.label if card else None,  # popis ostane, aj keď kartu neskôr odstráni
    )
    db.add(payment)
    db.flush()  # pridelí ID platbe, aby sa dalo zostaviť jej číslo
    # Ak čakal bankový prevod, už nie je potrebný – prípadné peniaze z neho vráti administrátor
    transfer = pending_transfer(db, rental)
    if transfer:
        transfer.status = PaymentStatus.FAILED
    mark_paid(db, payment)
    return payment


def pay_by_transfer(db: Session, rental: Rental) -> Payment:
    """Čakajúci bankový prevod. Opakovaná voľba prevodu vráti ten istý (nevzniknú duplicity)."""
    existing = pending_transfer(db, rental)
    if existing:
        return existing
    payment = Payment(
        user_id=rental.user_id,
        rental_id=rental.id,
        amount_cents=rental.price_cents,
        method=PaymentMethod.TRANSFER,
        provider="bank",
        provider_ref=rental.variable_symbol,  # podľa VS administrátor spáruje platbu z výpisu
    )
    db.add(payment)
    db.flush()
    return payment


def mark_refunded(db: Session, payment: Payment) -> bool:
    """Peniaze sme vrátili (napr. prevod prišiel po splatnosti a bajk už mal niekto iný).

    Zatiaľ len záznam – peniaze vracia administrátor ručne. So Stripe by tu bolo
    volanie stripe.Refund.create(...). Vráti False, ak platba nie je zaplatená.
    """
    if payment.status != PaymentStatus.PAID:
        return False
    payment.status = PaymentStatus.REFUNDED
    amount = f"{payment.amount_cents / 100:.2f}".replace(".", ",")
    notify(db, payment.user_id, NotificationCategory.PAYMENTS, "Platba vrátená",
           f"Sumu {amount} € za prenájom {payment.rental.code} sme vám vrátili.")
    return True


def mark_paid(db: Session, payment: Payment) -> None:
    """Platba prišla: označí ju ako zaplatenú, aktivuje prenájom a pošle notifikáciu.

    Volá sa po platbe kartou a z administrácie po prijatí bankového prevodu.
    """
    rental = payment.rental
    payment.status = PaymentStatus.PAID
    payment.paid_at = clock.now()

    if rental.status == RentalStatus.PENDING_PAYMENT:
        rental.status = RentalStatus.ACTIVE
    elif rental.status == RentalStatus.EXPIRED and rental.bike and rental.bike.status == BikeStatus.AVAILABLE:
        # Prevod prišiel po splatnosti, ale bajk je stále voľný – prenájom obnovíme.
        # Ak ho medzitým dostal niekto iný, rieši to administrátor (vrátenie peňazí).
        rental.status = RentalStatus.ACTIVE
        rental.bike.status = BikeStatus.RENTED

    amount = f"{payment.amount_cents / 100:.2f}".replace(".", ",")  # slovenský zápis: 30,00
    notify(
        db,
        rental.user_id,
        NotificationCategory.PAYMENTS,
        "Platba prijatá",
        f"Nájomné {amount} € za prenájom {rental.code} bolo uhradené.",
    )
