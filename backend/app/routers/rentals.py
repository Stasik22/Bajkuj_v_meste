"""Prenájom: rezervácia → platba → odomknutie/zamknutie → žiadosť o ukončenie.

Poradie krokov a stránky, ktoré ich volajú:
  POST /api/rentals                     rezervacia.html  – vytvorí prenájom a pridelí bajk
  POST /api/rentals/{id}/pay            platba.html      – zaplatenie kartou alebo prevodom
  POST /api/rentals/current/unlock      odomknutie.html
  POST /api/rentals/current/lock        zamknutie.html
  POST /api/rentals/current/end-request moj-prenajom.html

Stavy prenájmu a prechody medzi nimi sú opísané pri RentalStatus v app/models.py.
"""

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
from app.routers.cards import get_own_card
from app.services import locks, payments
from app.services.notify import notify

router = APIRouter(prefix="/rentals", tags=["Prenájom"])

# Otvorený prenájom = ešte neskončil (aj nezaplatený). Používateľ môže mať naraz len jeden.
OPEN = (RentalStatus.PENDING_PAYMENT, RentalStatus.ACTIVE, RentalStatus.END_REQUESTED)
# Bežiaci prenájom = zaplatený, bajk sa dá odomykať a zamykať.
RUNNING = (RentalStatus.ACTIVE, RentalStatus.END_REQUESTED)

LOCK_UNAVAILABLE = "Nepodarilo sa spojiť so zámkom. Skúste to znova."


def expire_unpaid(db: Session) -> None:
    """Nezaplatené prenájmy po splatnosti uvoľnia bajk pre ďalších záujemcov.

    Nebeží ako plánovaná úloha – volá sa na začiatku endpointov, ktoré prenájmy čítajú.
    Výsledok je rovnaký: kto sa pozrie, vidí aktuálny stav.
    """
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


def _get_own_rental(db: Session, user: User, rental_id: int) -> Rental:
    """Prenájom podľa ID, ale len ak patrí prihlásenému používateľovi.

    Cudzí prenájom vráti 404 (nie 403), aby sa nedalo zisťovať, ktoré ID existujú.
    """
    rental = db.get(Rental, rental_id)
    if not rental or rental.user_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Prenájom neexistuje.")
    return rental


def _get_running_rental(db: Session, user: User) -> Rental:
    """Zaplatený prenájom používateľa (na odomknutie, zamknutie, ukončenie); inak 404."""
    rental = db.scalar(
        select(Rental)
        .where(Rental.user_id == user.id, Rental.status.in_(RUNNING))
        .order_by(Rental.created_at.desc())
    )
    if not rental:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Nemáte aktívny prenájom.")
    return rental


def _local_time() -> str:
    """Aktuálny čas v Trnave pre texty notifikácií, napr. „14:05"."""
    return f"{clock.local_now():%H:%M}"


@router.get("", response_model=list[RentalOut])
def my_rentals(user: CurrentUser, db: DB) -> list[Rental]:
    """Všetky prenájmy používateľa, najnovšie prvé (prenajmy.html)."""
    expire_unpaid(db)
    query = select(Rental).where(Rental.user_id == user.id).order_by(Rental.created_at.desc())
    return list(db.scalars(query))


@router.post("", response_model=RentalOut, status_code=status.HTTP_201_CREATED)
def create_rental(data: RentalCreate, user: CurrentUser, db: DB) -> Rental:
    """Rezervácia: pridelí prvý voľný bajk zvoleného typu a vytvorí prenájom čakajúci na platbu.

    409, ak už používateľ má otvorený prenájom alebo nie je voľný bajk daného typu.
    """
    expire_unpaid(db)  # aby sa uvoľnili bajky z prepadnutých rezervácií
    already = db.scalar(select(Rental).where(Rental.user_id == user.id, Rental.status.in_(OPEN)))
    if already:
        raise HTTPException(status.HTTP_409_CONFLICT, "Už máte otvorený prenájom. Nájdete ho v Prehľade.")

    # with_for_update zabráni tomu, aby dvaja ľudia dostali ten istý bajk (na PostgreSQL);
    # skip_locked: ak bajk práve rezervuje niekto iný, vezmeme ďalší voľný
    bike = db.scalar(
        select(Bike)
        .where(Bike.type == data.bike_type, Bike.status == BikeStatus.AVAILABLE)
        .order_by(Bike.number)
        .limit(1)
        .with_for_update(skip_locked=True)
    )
    if not bike:
        raise HTTPException(status.HTTP_409_CONFLICT, "Bajk tohto typu momentálne nie je dostupný.")

    bike.status = BikeStatus.RENTED  # bajk je obsadený už od rezervácie, nie až od platby
    rental = Rental(
        user_id=user.id,
        bike=bike,
        bike_type=data.bike_type,
        start_date=data.start_date,
        # -1, lebo prvý deň sa počíta: 365 dní od 1. 1. je do 31. 12. vrátane
        end_date=data.start_date + timedelta(days=settings.rental_days - 1),
        price_cents=settings.rental_price_cents,
    )
    db.add(rental)
    db.flush()  # pridelí ID, ktoré potrebujeme na číslo prenájmu v notifikácii
    notify(db, user.id, NotificationCategory.REQUESTS, "Prenájom je potvrdený",
           f"Prenájom {rental.code} čaká na platbu do {rental.payment_due:%d. %m. %Y}.")
    db.commit()
    return rental


# Pozor na poradie: /current musí byť pred /{rental_id}, inak by sa „current" bral ako ID.
@router.get("/current", response_model=RentalOut)
def current_rental(user: CurrentUser, db: DB) -> Rental:
    """Zaplatený prenájom používateľa (moj-prenajom.html, odomknutie, zamknutie); 404, ak nemá."""
    return _get_running_rental(db, user)


@router.get("/{rental_id}", response_model=RentalOut)
def get_rental(rental_id: int, user: CurrentUser, db: DB) -> Rental:
    """Jeden prenájom používateľa (platba.html ho načíta podľa ?prenajom=ID)."""
    expire_unpaid(db)
    return _get_own_rental(db, user, rental_id)


@router.post("/{rental_id}/pay", response_model=PayResult)
def pay(rental_id: int, user: CurrentUser, db: DB, data: PayIn | None = None) -> PayResult:
    """Zaplatenie prenájmu.

    Karta:  prenájom je hneď aktívny (zatiaľ testovací režim, pozri services/payments.py).
            S card_id sa platí uloženou kartou (karty.html); musí patriť používateľovi a platiť.
    Prevod: vznikne čakajúca platba a odpoveď obsahuje bankové údaje; prenájom sa
            aktivuje, až keď administrátor potvrdí prijatie peňazí.
    409, ak prenájom už nečaká na platbu (zaplatený, zrušený, vypršaný).
    """
    expire_unpaid(db)
    rental = _get_own_rental(db, user, rental_id)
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
        card = get_own_card(db, user, data.card_id) if data and data.card_id else None
        if card and card.is_expired:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Karta je po dátume platnosti. Vyberte inú.")
        payment = payments.pay_by_card(db, rental, card)
        bank = None
    db.commit()
    return PayResult(
        payment=PaymentOut.model_validate(payment),
        rental=RentalOut.model_validate(rental),
        bank=bank,
    )


@router.post("/{rental_id}/cancel", response_model=RentalOut)
def cancel(rental_id: int, user: CurrentUser, db: DB) -> Rental:
    """Zrušenie nezaplatenej rezervácie; bajk sa hneď uvoľní pre ostatných."""
    rental = _get_own_rental(db, user, rental_id)
    if rental.status != RentalStatus.PENDING_PAYMENT:
        raise HTTPException(status.HTTP_409_CONFLICT, "Zrušiť sa dá len nezaplatený prenájom.")
    rental.status = RentalStatus.CANCELLED
    if rental.bike:
        rental.bike.status = BikeStatus.AVAILABLE
    db.commit()
    return rental


@router.post("/current/unlock", response_model=RentalOut)
def unlock(data: UnlockIn, user: CurrentUser, db: DB) -> Rental:
    """Odomknutie bajku. Kontroly v tomto poradí:

    1. číslo z rámu patrí bajku z prenájmu (400) – nedá sa odomknúť cudzí bajk,
    2. dnešok je v období prenájmu (400),
    3. zámok odpovedal (503 – front ponúkne „Skúsiť znova").
    """
    rental = _get_running_rental(db, user)
    if not rental.bike or rental.bike.number != data.bike_number:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, f"Bajk č. {data.bike_number} nie je váš. Skontrolujte číslo na ráme.")
    if not rental.start_date <= clock.today() <= rental.end_date:
        raise HTTPException(status.HTTP_400_BAD_REQUEST,
                            f"Prenájom platí od {rental.start_date:%d. %m. %Y} do {rental.end_date:%d. %m. %Y}.")
    try:
        locks.unlock(rental.bike)
    except locks.LockError:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, LOCK_UNAVAILABLE)
    rental.bike.is_locked = False
    if rental.handed_over_at is None:
        rental.handed_over_at = clock.now()  # prvé odomknutie = prevzatie bajku (dokumenty.html)
    notify(db, user.id, NotificationCategory.RENTAL, "Bajk je odomknutý",
           f"Bajk č. {rental.bike.number} ste odomkli o {_local_time()}.")
    db.commit()
    return rental


@router.post("/current/lock", response_model=RentalOut)
def lock(data: LockIn, user: CurrentUser, db: DB) -> Rental:
    """Zamknutie bajku. Kontrolný zoznam (stojan, chodník, strmeň) overí už LockIn."""
    rental = _get_running_rental(db, user)
    if not rental.bike:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "K prenájmu zatiaľ nie je pridelený bajk.")
    try:
        locks.lock(rental.bike)
    except locks.LockError:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, LOCK_UNAVAILABLE)
    rental.bike.is_locked = True
    notify(db, user.id, NotificationCategory.RENTAL, "Bajk je zamknutý",
           f"Bajk č. {rental.bike.number} ste zamkli o {_local_time()}.")
    db.commit()
    return rental


@router.post("/current/end-request", response_model=RentalOut)
def request_end(data: EndRequestIn, user: CurrentUser, db: DB) -> Rental:
    """Žiadosť o predčasné ukončenie. Prenájom beží ďalej, kým ho administrátor neukončí."""
    rental = _get_running_rental(db, user)
    if rental.status == RentalStatus.END_REQUESTED:
        raise HTTPException(status.HTTP_409_CONFLICT, "O ukončenie ste už požiadali.")
    rental.status = RentalStatus.END_REQUESTED
    rental.end_reason = data.reason
    notify(db, user.id, NotificationCategory.REQUESTS, "Žiadosť o ukončenie prijatá",
           f"Ozveme sa vám a dohodneme vrátenie bajku č. {rental.bike_number}.")
    db.commit()
    return rental
