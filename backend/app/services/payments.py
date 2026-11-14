"""Platby za prenájom.

Karta: zatiaľ beží „dev" režim – platba je hneď zaplatená, aby sa dal vyskúšať celý
proces. Pre ostrú prevádzku sem patrí Stripe:
  1. vytvoriť Stripe Checkout Session / PaymentIntent a vrátiť jej URL,
  2. potvrdenie prijať cez webhook a až vtedy zavolať mark_paid().
  Čísla kariet NIKDY neposielajte na tento server – zadávajú sa priamo do Stripe.

Bankový prevod: vznikne čakajúca platba s variabilným symbolom. Keď peniaze prídu,
administrátor ju v /admin → Platby označí ako zaplatenú (akcia „Označiť ako zaplatené").
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app import clock
from app.models import (
    BikeStatus,
    NotificationCategory,
    Payment,
    PaymentMethod,
    PaymentStatus,
    Rental,
    RentalStatus,
)
from app.services.notify import notify


def pending_transfer(db: Session, rental: Rental) -> Payment | None:
    return db.scalar(
        select(Payment).where(
            Payment.rental_id == rental.id,
            Payment.method == PaymentMethod.TRANSFER,
            Payment.status == PaymentStatus.PENDING,
        )
    )


def pay_by_card(db: Session, rental: Rental) -> Payment:
    payment = Payment(
        user_id=rental.user_id,
        rental_id=rental.id,
        amount_cents=rental.price_cents,
        method=PaymentMethod.CARD,
        provider="dev",
    )
    db.add(payment)
    db.flush()
    # Ak čakal bankový prevod, už nie je potrebný
    transfer = pending_transfer(db, rental)
    if transfer:
        transfer.status = PaymentStatus.FAILED
    mark_paid(db, payment)
    return payment


def pay_by_transfer(db: Session, rental: Rental) -> Payment:
    existing = pending_transfer(db, rental)
    if existing:
        return existing
    payment = Payment(
        user_id=rental.user_id,
        rental_id=rental.id,
        amount_cents=rental.price_cents,
        method=PaymentMethod.TRANSFER,
        provider="bank",
        provider_ref=rental.variable_symbol,
    )
    db.add(payment)
    db.flush()
    return payment


def mark_paid(db: Session, payment: Payment) -> None:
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

    amount = f"{payment.amount_cents / 100:.2f}".replace(".", ",")
    notify(
        db,
        rental.user_id,
        NotificationCategory.PAYMENTS,
        "Platba prijatá",
        f"Nájomné {amount} € za prenájom {rental.code} bolo uhradené.",
    )
