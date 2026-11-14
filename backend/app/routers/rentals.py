"""Prenájom: rezervácia → platba → odomknutie/zamknutie → žiadosť o ukončenie."""

from datetime import timedelta

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import clock
from app.config import settings
from app.deps import DB, CurrentUser
from app.models import (
    Bike,
    BikeStatus,
    NotificationCategory,
    PaymentMethod,
    Rental,
    RentalStatus,
    User,
)
from app.schemas import (
    BankDetails,
    EndRequestIn,
    LockIn,
    PayIn,
    PaymentOut,
    PayResult,
    RentalCreate,
    RentalOut,
    UnlockIn,
)
from app.services import locks, payments
from app.services.notify import notify

router = APIRouter(prefix="/rentals", tags=["Prenájom"])

OPEN = (RentalStatus.PENDING_PAYMENT, RentalStatus.ACTIVE, RentalStatus.END_REQUESTED)
RUNNING = (RentalStatus.ACTIVE, RentalStatus.END_REQUESTED)

TYPE_NAMES = {"mestsky": "Mestský", "juniorsky": "Juniorský", "seniorsky": "Seniorský"}


def expire_unpaid(db: Session) -> None:
    """Nezaplatené prenájmy po splatnosti uvoľnia bajk pre ďalších záujemcov."""
    limit = clock.now() - timedelta(days=settings.payment_due_days)
    stale = db.scalars(
        select(Rental).where(Rental.status == RentalStatus.PENDING_PAYMENT, Rental.created_at < limit)
    ).all()
    for rental in stale:
        rental.status = RentalStatus.EXPIRED
        if rental.bike and rental.bike.status == BikeStatus.RENTED:
            rental.bike.status = BikeStatus.AVAILABLE
        notify(db, rental.user_id, NotificationCategory.PAYMENTS, "Rezervácia vypršala",
               f"Prenájom {rental.code} nebol zaplatený do splatnosti a bajk sme uvoľnili.")
    if stale:
        db.commit()


def _own(db: Session, user: User, rental_id: int) -> Rental:
    rental = db.get(Rental, rental_id)
    if not rental or rental.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Prenájom neexistuje.")
    return rental


def _current(db: Session, user: User) -> Rental:
    rental = db.scalar(
        select(Rental)
        .where(Rental.user_id == user.id, Rental.status.in_(RUNNING))
        .order_by(Rental.created_at.desc())
    )
    if not rental:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Nemáte aktívny prenájom.")
    return rental


def _time() -> str:
    return f"{clock.local_now():%H:%M}"


@router.get("", response_model=list[RentalOut])
def my_rentals(user: CurrentUser, db: DB) -> list[Rental]:
    expire_unpaid(db)
    query = select(Rental).where(Rental.user_id == user.id).order_by(Rental.created_at.desc())
    return list(db.scalars(query))


@router.post("", response_model=RentalOut, status_code=status.HTTP_201_CREATED)
def create_rental(data: RentalCreate, user: CurrentUser, db: DB) -> Rental:
    expire_unpaid(db)
    already = db.scalar(select(Rental).where(Rental.user_id == user.id, Rental.status.in_(OPEN)))
    if already:
        raise HTTPException(status.HTTP_409_CONFLICT, "Už máte otvorený prenájom. Nájdete ho v Prehľade.")

    # with_for_update zabráni tomu, aby dvaja ľudia dostali ten istý bajk (na PostgreSQL)
    bike = db.scalar(
        select(Bike)
        .where(Bike.type == data.bike_type, Bike.status == BikeStatus.AVAILABLE)
        .order_by(Bike.number)
        .limit(1)
        .with_for_update(skip_locked=True)
    )
    if not bike:
        raise HTTPException(status.HTTP_409_CONFLICT, "Bajk tohto typu momentálne nie je dostupný.")

    bike.status = BikeStatus.RENTED
    rental = Rental(
        user_id=user.id,
        bike=bike,
        bike_type=data.bike_type,
        start_date=data.start_date,
        end_date=data.start_date + timedelta(days=settings.rental_days - 1),
        price_cents=settings.rental_price_cents,
    )
    db.add(rental)
    db.flush()
    notify(db, user.id, NotificationCategory.REQUESTS, "Prenájom je potvrdený",
           f"Prenájom {rental.code} čaká na platbu do {rental.payment_due:%d. %m. %Y}.")
    db.commit()
    return rental


@router.get("/current", response_model=RentalOut)
def current_rental(user: CurrentUser, db: DB) -> Rental:
    return _current(db, user)


@router.get("/{rental_id}", response_model=RentalOut)
def get_rental(rental_id: int, user: CurrentUser, db: DB) -> Rental:
    expire_unpaid(db)
    return _own(db, user, rental_id)


@router.post("/{rental_id}/pay", response_model=PayResult)
def pay(rental_id: int, user: CurrentUser, db: DB, data: PayIn | None = None) -> PayResult:
    expire_unpaid(db)
    rental = _own(db, user, rental_id)
    if rental.status != RentalStatus.PENDING_PAYMENT:
        raise HTTPException(status.HTTP_409_CONFLICT, "Tento prenájom už nie je možné zaplatiť.")

    method = data.method if data else PaymentMethod.CARD
    if method == PaymentMethod.TRANSFER:
        payment = payments.pay_by_transfer(db, rental)
        bank = BankDetails(
            recipient=settings.bank_recipient,
            iban=settings.bank_iban,
            variable_symbol=rental.variable_symbol,
            amount_eur=rental.price_eur,
        )
    else:
        payment = payments.pay_by_card(db, rental)
        bank = None
    db.commit()
    return PayResult(
        payment=PaymentOut.model_validate(payment),
        rental=RentalOut.model_validate(rental),
        bank=bank,
    )


@router.post("/{rental_id}/cancel", response_model=RentalOut)
def cancel(rental_id: int, user: CurrentUser, db: DB) -> Rental:
    rental = _own(db, user, rental_id)
    if rental.status != RentalStatus.PENDING_PAYMENT:
        raise HTTPException(status.HTTP_409_CONFLICT, "Zrušiť sa dá len nezaplatený prenájom.")
    rental.status = RentalStatus.CANCELLED
    if rental.bike:
        rental.bike.status = BikeStatus.AVAILABLE
    db.commit()
    return rental


@router.post("/current/unlock", response_model=RentalOut)
def unlock(data: UnlockIn, user: CurrentUser, db: DB) -> Rental:
    rental = _current(db, user)
    if not rental.bike or rental.bike.number != data.bike_number:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Bajk č. {data.bike_number} nie je váš. Skontrolujte číslo na ráme.")
    if not rental.start_date <= clock.today() <= rental.end_date:
        raise HTTPException(status.HTTP_400_BAD_REQUEST,
                            f"Prenájom platí od {rental.start_date:%d. %m. %Y} do {rental.end_date:%d. %m. %Y}.")
    try:
        locks.unlock(rental.bike)
    except locks.LockError:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Nepodarilo sa spojiť so zámkom. Skúste to znova.")
    rental.bike.is_locked = False
    notify(db, user.id, NotificationCategory.RENTAL, "Bajk je odomknutý",
           f"Bajk č. {rental.bike.number} ste odomkli o {_time()}.")
    db.commit()
    return rental


@router.post("/current/lock", response_model=RentalOut)
def lock(data: LockIn, user: CurrentUser, db: DB) -> Rental:
    rental = _current(db, user)
    if not rental.bike:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "K prenájmu zatiaľ nie je pridelený bajk.")
    try:
        locks.lock(rental.bike)
    except locks.LockError:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Nepodarilo sa spojiť so zámkom. Skúste to znova.")
    rental.bike.is_locked = True
    notify(db, user.id, NotificationCategory.RENTAL, "Bajk je zamknutý",
           f"Bajk č. {rental.bike.number} ste zamkli o {_time()}.")
    db.commit()
    return rental


@router.post("/current/end-request", response_model=RentalOut)
def request_end(data: EndRequestIn, user: CurrentUser, db: DB) -> Rental:
    rental = _current(db, user)
    if rental.status == RentalStatus.END_REQUESTED:
        raise HTTPException(status.HTTP_409_CONFLICT, "O ukončenie ste už požiadali.")
    rental.status = RentalStatus.END_REQUESTED
    rental.end_reason = data.reason
    notify(db, user.id, NotificationCategory.REQUESTS, "Žiadosť o ukončenie prijatá",
           f"Ozveme sa vám a dohodneme vrátenie bajku č. {rental.bike_number}.")
    db.commit()
    return rental
