from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, select, update

from app.deps import DB, CurrentUser
from app.models import Notification, Payment, PaymentStatus, Rental, RentalStatus, User
from app.routers.auth import EMAIL_TAKEN, find_by_email
from app.routers.rentals import OPEN, expire_unpaid
from app.schemas import NotificationOut, OverviewOut, PaymentOut, ProfileUpdate, RentalOut, UserOut

router = APIRouter(prefix="/me", tags=["Môj účet"])


@router.get("/overview", response_model=OverviewOut)
def overview(user: CurrentUser, db: DB) -> OverviewOut:
    expire_unpaid(db)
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
    changes = data.model_dump(exclude_unset=True)
    if "email" in changes:
        changes["email"] = changes["email"].lower()
        other = find_by_email(db, changes["email"])
        if other and other.id != user.id:
            raise HTTPException(status.HTTP_409_CONFLICT, EMAIL_TAKEN)
    for field, value in changes.items():
        if value is None and field in ("first_name", "last_name", "email", "phone"):
            continue  # povinné údaje sa nedajú vymazať
        setattr(user, field, value)
    db.commit()
    return user


@router.get("/payments", response_model=list[PaymentOut])
def my_payments(user: CurrentUser, db: DB) -> list[Payment]:
    query = select(Payment).where(Payment.user_id == user.id).order_by(Payment.created_at.desc())
    return list(db.scalars(query))


@router.get("/notifications", response_model=list[NotificationOut])
def my_notifications(user: CurrentUser, db: DB, limit: int = 50) -> list[Notification]:
    query = (
        select(Notification)
        .where(Notification.user_id == user.id)
        .order_by(Notification.created_at.desc(), Notification.id.desc())
        .limit(min(max(limit, 1), 200))
    )
    return list(db.scalars(query))


@router.post("/notifications/read-all", status_code=status.HTTP_204_NO_CONTENT)
def mark_all_read(user: CurrentUser, db: DB) -> None:
    db.execute(update(Notification).where(Notification.user_id == user.id).values(is_read=True))
    db.commit()


@router.post("/notifications/{notification_id}/read", response_model=NotificationOut)
def mark_read(notification_id: int, user: CurrentUser, db: DB) -> Notification:
    notification = db.get(Notification, notification_id)
    if not notification or notification.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Notifikácia neexistuje.")
    notification.is_read = True
    db.commit()
    return notification
