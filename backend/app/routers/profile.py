"""Môj účet: prehľad, profil, platby a notifikácie (stránky v sekcii účtu).

Všetky endpointy sú len pre prihláseného používateľa (CurrentUser) a vždy pracujú
iba s jeho vlastnými dátami – filtrujú podľa user.id.
"""

from fastapi import APIRouter, BackgroundTasks, HTTPException, Response, status
from sqlalchemy import func, select, update

from app.deps import DB, CurrentUser
from app.errors import FieldError
from app.models import Notification, NotificationCategory, Payment, PaymentStatus, Rental, RentalStatus, User
from app.routers.auth import EMAIL_TAKEN, find_by_email, send_password_changed_email, set_session
from app.routers.rentals import OPEN, expire_unpaid
from app.schemas import (
    ChangePasswordIn,
    NotificationOut,
    OverviewOut,
    PaymentOut,
    ProfileUpdate,
    RentalOut,
    UserOut,
)
from app.security import hash_password, verify_password
from app.services.notify import notify

router = APIRouter(prefix="/me", tags=["Môj účet"])

# Tieto údaje sa pri úprave profilu nedajú vymazať (prázdna hodnota sa ignoruje)
REQUIRED_FIELDS = ("first_name", "last_name", "email", "phone")


@router.get("/overview", response_model=OverviewOut)
def overview(user: CurrentUser, db: DB) -> OverviewOut:
    """Všetko pre hlavičku a bočné menu účtu jednou požiadavkou.

    Meno do menu, počet neprečítaných notifikácií a nezaplatených prenájmov (červené
    odznaky), aktuálny prenájom a posledná platba (karty na prehlad.html).
    """
    expire_unpaid(db)  # nech sa nezaplatené rezervácie po splatnosti neukazujú ako otvorené
    unread = db.scalar(
        select(func.count()).select_from(Notification).where(
            Notification.user_id == user.id, Notification.is_read.is_(False)
        )
    )
    unpaid = db.scalar(
        select(func.count()).select_from(Rental).where(
            Rental.user_id == user.id, Rental.status == RentalStatus.PENDING_PAYMENT
        )
    )
    # Najnovší otvorený prenájom (používateľ môže mať naraz najviac jeden, pozri create_rental)
    rental = db.scalar(
        select(Rental)
        .where(Rental.user_id == user.id, Rental.status.in_(OPEN))
        .order_by(Rental.created_at.desc())
    )
    last_payment = db.scalar(
        select(Payment)
        .where(Payment.user_id == user.id, Payment.status == PaymentStatus.PAID)
        .order_by(Payment.paid_at.desc())
    )
    return OverviewOut(
        user=UserOut.model_validate(user),
        unread_notifications=unread or 0,
        unpaid_rentals=unpaid or 0,
        rental=RentalOut.model_validate(rental) if rental else None,
        last_payment=PaymentOut.model_validate(last_payment) if last_payment else None,
    )


@router.patch("", response_model=UserOut)
def update_profile(data: ProfileUpdate, user: CurrentUser, db: DB) -> User:
    """Uloží zmeny z profil.html. 409, ak nový e-mail už používa iný účet."""
    changes = data.model_dump(exclude_unset=True)  # len polia, ktoré front naozaj poslal
    if "email" in changes:
        changes["email"] = changes["email"].lower()
        other = find_by_email(db, changes["email"])
        if other and other.id != user.id:
            raise HTTPException(status.HTTP_409_CONFLICT, EMAIL_TAKEN)
    for field, value in changes.items():
        if value is None and field in REQUIRED_FIELDS:
            continue  # povinné údaje sa nedajú vymazať
        setattr(user, field, value)
    db.commit()
    return user


@router.post("/password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(data: ChangePasswordIn, user: CurrentUser, db: DB, response: Response,
                    background: BackgroundTasks) -> None:
    """„Zmeniť heslo" v profile.

    Súčasné heslo treba zadať aj tu – keby niekto našiel odomknutý počítač, heslo nezmení.
    Po zmene sa odhlásia ostatné zariadenia; toto ostane prihlásené (dostane novú cookie).
    """
    if not verify_password(data.current_password, user.password_hash):
        raise FieldError("current_password", "Súčasné heslo nie je správne.")
    if data.new_password == data.current_password:
        raise FieldError("new_password", "Nové heslo musí byť iné ako súčasné.")
    user.password_hash = hash_password(data.new_password)
    notify(db, user.id, NotificationCategory.REQUESTS, "Heslo bolo zmenené",
           "Heslo ste si zmenili v profile. Ostatné zariadenia sme odhlásili.")
    db.commit()
    # Bežné prihlásenie (do zatvorenia prehliadača) – nepredlžujeme ho viac, než bolo
    set_session(response, user, remember=False)
    background.add_task(send_password_changed_email, user.email, user.first_name)


@router.get("/payments", response_model=list[PaymentOut])
def my_payments(user: CurrentUser, db: DB) -> list[Payment]:
    """Všetky platby používateľa, najnovšie prvé (platby.html)."""
    query = select(Payment).where(Payment.user_id == user.id).order_by(Payment.created_at.desc())
    return list(db.scalars(query))


@router.get("/notifications", response_model=list[NotificationOut])
def my_notifications(user: CurrentUser, db: DB, limit: int = 50) -> list[Notification]:
    """Notifikácie, najnovšie prvé (notifikacie.html). limit = koľko ich vrátiť, najviac 200."""
    query = (
        select(Notification)
        .where(Notification.user_id == user.id)
        # Pri rovnakom čase rozhodne ID, aby poradie bolo vždy rovnaké
        .order_by(Notification.created_at.desc(), Notification.id.desc())
        .limit(min(max(limit, 1), 200))
    )
    return list(db.scalars(query))


@router.post("/notifications/read-all", status_code=status.HTTP_204_NO_CONTENT)
def mark_all_read(user: CurrentUser, db: DB) -> None:
    """Tlačidlo „Označiť všetko ako prečítané"."""
    db.execute(update(Notification).where(Notification.user_id == user.id).values(is_read=True))
    db.commit()


@router.post("/notifications/{notification_id}/read", response_model=NotificationOut)
def mark_read(notification_id: int, user: CurrentUser, db: DB) -> Notification:
    """Označí jednu notifikáciu ako prečítanú. Cudzia notifikácia vráti 404, akoby neexistovala."""
    notification = db.get(Notification, notification_id)
    if not notification or notification.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Notifikácia neexistuje.")
    notification.is_read = True
    db.commit()
    return notification
