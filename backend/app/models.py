"""Databázové tabuľky. Hodnoty enumov sú rovnaké ako vo fronte (data-type, data-status).
Po zmene tu vytvorte migráciu: uv run alembic revision --autogenerate -m "popis"

Prehľad:
  User                 – účet zákazníka (aj administrátora, is_admin)
  Station, Bike        – stanovištia a bajky na mape
  Rental               – ročný prenájom jedného bajku
  Payment              – platba za prenájom (kartou alebo prevodom)
  PaymentCard          – uložená platobná karta (len bezpečné údaje, nikdy celé číslo)
  Notification         – správy v účte (notifikacie.html)
  InterestRegistration, NotifySubscription, ContactMessage – verejné formuláre bez účtu

Sumy sú v centoch (int), nikdy nie v desatinných číslach – 0,1 + 0,2 by inak nebolo 0,3.
"""

from datetime import date, datetime, timedelta
from enum import StrEnum

from sqlalchemy import Enum, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app import clock
from app.config import settings
from app.db import Base


def _enum(cls: type[StrEnum]) -> Enum:
    """Enum uložený ako obyčajný text (napr. "mestsky"), nie ako typ databázy.

    Pridanie novej hodnoty potom nepotrebuje zložitú migráciu a v databáze je
    rovnaký text, aký posiela front.
    """
    return Enum(cls, native_enum=False, length=20, values_callable=lambda e: [m.value for m in e])


class BikeType(StrEnum):
    """Typ bicykla podľa veku jazdca."""

    MESTSKY = "mestsky"
    JUNIORSKY = "juniorsky"
    SENIORSKY = "seniorsky"


class BikeStatus(StrEnum):
    AVAILABLE = "available"  # voľný, dá sa prenajať
    RENTED = "rented"  # pridelený niektorému prenájmu
    UNAVAILABLE = "unavailable"  # v servise, poškodený a pod. – nastavuje administrátor


class RentalStatus(StrEnum):
    """Životný cyklus prenájmu:

        PENDING_PAYMENT ──platba──▶ ACTIVE ──žiadosť──▶ END_REQUESTED ──admin──▶ ENDED
              │
              ├── používateľ zruší ──▶ CANCELLED
              └── nezaplatí včas  ──▶ EXPIRED (bajk sa uvoľní)
    """

    PENDING_PAYMENT = "pending_payment"  # rezervovaný, čaká na platbu; bajk je už pridelený
    ACTIVE = "active"  # zaplatený, bajk sa dá odomykať a zamykať
    END_REQUESTED = "end_requested"  # používateľ chce skončiť skôr; bajk zatiaľ stále používa
    ENDED = "ended"  # ukončený (nastavuje administrátor po vrátení bajku)
    CANCELLED = "cancelled"  # zrušený pred zaplatením
    EXPIRED = "expired"  # nezaplatený do splatnosti


class PaymentStatus(StrEnum):
    PENDING = "pending"  # bankový prevod čaká, kým peniaze prídu na účet
    PAID = "paid"
    FAILED = "failed"  # neúspešná alebo nahradená inou platbou
    REFUNDED = "refunded"  # vrátená (rieši administrátor)


class PaymentMethod(StrEnum):
    CARD = "card"
    TRANSFER = "transfer"


class NotificationCategory(StrEnum):
    """Zodpovedá data-category na notifikacie.html."""

    RENTAL = "rental"
    PAYMENTS = "payments"
    DOCUMENTS = "documents"
    REQUESTS = "requests"


class User(Base):
    """Účet zákazníka. Administrátor je bežný používateľ s is_admin = True."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)  # vždy malými písmenami
    password_hash: Mapped[str] = mapped_column(String(255))  # odtlačok hesla, nie heslo (app/security.py)
    first_name: Mapped[str] = mapped_column(String(100))
    last_name: Mapped[str] = mapped_column(String(100))
    phone: Mapped[str] = mapped_column(String(30))
    # Adresu a dátum narodenia používateľ dopĺňa neskôr v profile, preto môžu byť prázdne
    birth_date: Mapped[date | None]
    residence: Mapped[str | None] = mapped_column(String(20))  # trvaly | prechodny
    street: Mapped[str | None] = mapped_column(String(200))
    postal_code: Mapped[str | None] = mapped_column(String(10))
    city: Mapped[str] = mapped_column(String(100), default="Trnava")
    is_admin: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(default=clock.now)

    rentals: Mapped[list["Rental"]] = relationship(back_populates="user")

    def __str__(self) -> str:
        return self.email


class Station(Base):
    """Stanovište, kde bajky stoja. Súradnice sú GPS (lat = zemepisná šírka, lng = dĺžka)."""

    __tablename__ = "stations"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(20), unique=True)  # krátky identifikátor pre front, napr. „s1"
    name: Mapped[str] = mapped_column(String(200))
    address: Mapped[str | None] = mapped_column(String(200))
    lat: Mapped[float]
    lng: Mapped[float]

    bikes: Mapped[list["Bike"]] = relationship(back_populates="station")

    def __str__(self) -> str:
        return self.name


class Bike(Base):
    """Jeden fyzický bicykel so zámkom. Číslo je napísané na ráme."""

    __tablename__ = "bikes"

    id: Mapped[int] = mapped_column(primary_key=True)
    number: Mapped[str] = mapped_column(String(10), unique=True, index=True)  # „0009"
    type: Mapped[BikeType] = mapped_column(_enum(BikeType))
    status: Mapped[BikeStatus] = mapped_column(_enum(BikeStatus), default=BikeStatus.AVAILABLE)
    is_locked: Mapped[bool] = mapped_column(default=True)  # stav zámku podľa poslednej akcie v aplikácii
    lat: Mapped[float]  # posledná známa poloha
    lng: Mapped[float]
    station_id: Mapped[int | None] = mapped_column(ForeignKey("stations.id"))  # None = mimo stanovišťa

    station: Mapped[Station | None] = relationship(back_populates="bikes")

    def __str__(self) -> str:
        return f"Bajk č. {self.number}"


class Rental(Base):
    """Prenájom jedného bajku na rok. Stavy a prechody medzi nimi: pozri RentalStatus.

    Vlastnosti (@property) nižšie sa v databáze neukladajú – počítajú sa z uložených
    stĺpcov a API ich posiela frontu (RentalOut v app/schemas.py).
    """

    __tablename__ = "rentals"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    bike_id: Mapped[int | None] = mapped_column(ForeignKey("bikes.id"))
    bike_type: Mapped[BikeType] = mapped_column(_enum(BikeType))
    status: Mapped[RentalStatus] = mapped_column(_enum(RentalStatus), default=RentalStatus.PENDING_PAYMENT)
    start_date: Mapped[date]  # prvý deň, kedy sa dá bajk odomknúť
    end_date: Mapped[date]  # posledný deň (vrátane)
    price_cents: Mapped[int]  # cena v čase rezervácie – neskoršia zmena ceny ho neovplyvní
    end_reason: Mapped[str | None] = mapped_column(String(300))  # dôvod zo žiadosti o ukončenie
    # Kedy nájomca bajk prvý raz odomkol = prevzal ho. Podľa toho vznikne odovzdávací protokol.
    handed_over_at: Mapped[datetime | None]
    created_at: Mapped[datetime] = mapped_column(default=clock.now)

    user: Mapped[User] = relationship(back_populates="rentals")
    bike: Mapped[Bike | None] = relationship()
    payments: Mapped[list["Payment"]] = relationship(back_populates="rental")

    def __str__(self) -> str:
        return self.code

    @property
    def code(self) -> str:
        """Číslo prenájmu, ako ho ukazuje web: P-2026-0001."""
        return f"P-{clock.to_local(self.created_at).year}-{self.id:04d}"

    @property
    def variable_symbol(self) -> str:
        """Variabilný symbol pre bankový prevod: rok + ID na 6 miest, napr. 2026000001."""
        return f"{clock.to_local(self.created_at).year}{self.id:06d}"

    @property
    def payment_due(self) -> date:
        """Dokedy treba zaplatiť; potom prenájom vyprší (expire_unpaid v routers/rentals.py)."""
        return clock.to_local(self.created_at).date() + timedelta(days=settings.payment_due_days)

    @property
    def days_left(self) -> int | None:
        """Koľko dní prenájmu ešte zostáva (vrátane dneška); None, ak prenájom nebeží."""
        if self.status not in (RentalStatus.ACTIVE, RentalStatus.END_REQUESTED):
            return None
        start = max(self.start_date, clock.today())  # pred začiatkom sa počíta celé obdobie
        return max(0, (self.end_date - start).days + 1)

    # Pohodlné skratky pre API, aby front nemusel čítať vnorený objekt bajku
    @property
    def bike_number(self) -> str | None:
        return self.bike.number if self.bike else None

    @property
    def bike_locked(self) -> bool | None:
        return self.bike.is_locked if self.bike else None

    @property
    def price_eur(self) -> float:
        return self.price_cents / 100


class Payment(Base):
    """Platba za prenájom. Jeden prenájom môže mať viac platieb (napr. zrušený prevod a potom karta)."""

    __tablename__ = "payments"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    rental_id: Mapped[int] = mapped_column(ForeignKey("rentals.id"), index=True)
    amount_cents: Mapped[int]
    currency: Mapped[str] = mapped_column(String(3), default="EUR")
    method: Mapped[PaymentMethod] = mapped_column(_enum(PaymentMethod), default=PaymentMethod.CARD)
    status: Mapped[PaymentStatus] = mapped_column(_enum(PaymentStatus), default=PaymentStatus.PENDING)
    provider: Mapped[str] = mapped_column(String(20))  # „dev", „stripe", „bank"
    provider_ref: Mapped[str | None] = mapped_column(String(100))  # variabilný symbol alebo ID platby v Stripe
    card_label: Mapped[str | None] = mapped_column(String(40))  # „Visa •••• 4242", ak sa platilo uloženou kartou
    created_at: Mapped[datetime] = mapped_column(default=clock.now)
    paid_at: Mapped[datetime | None]

    rental: Mapped[Rental] = relationship(back_populates="payments")

    def __str__(self) -> str:
        return self.code

    @property
    def code(self) -> str:
        """Číslo platby, ako ho ukazuje web: PL-2026-00001."""
        return f"PL-{clock.to_local(self.created_at).year}-{self.id:05d}"

    @property
    def amount_eur(self) -> float:
        return self.amount_cents / 100


class CardBrand(StrEnum):
    VISA = "visa"
    MASTERCARD = "mastercard"
    MAESTRO = "maestro"
    AMEX = "amex"
    OTHER = "other"


CARD_BRAND_NAMES = {
    CardBrand.VISA: "Visa",
    CardBrand.MASTERCARD: "Mastercard",
    CardBrand.MAESTRO: "Maestro",
    CardBrand.AMEX: "American Express",
    CardBrand.OTHER: "Karta",
}


class PaymentCard(Base):
    """Uložená platobná karta (karty.html).

    Ukladáme len to, čo treba na zobrazenie: typ, posledné 4 číslice, platnosť a meno.
    Celé číslo karty ani CVC sem nikdy neprídu – zadávajú sa do platobnej brány
    (Stripe) a tá nám vráti len svoje ID karty (provider_ref).
    """

    __tablename__ = "payment_cards"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    brand: Mapped[CardBrand] = mapped_column(_enum(CardBrand))
    last4: Mapped[str] = mapped_column(String(4))
    exp_month: Mapped[int]
    exp_year: Mapped[int]  # celý rok, napr. 2028
    holder_name: Mapped[str] = mapped_column(String(100))
    provider: Mapped[str] = mapped_column(String(20))  # „dev" (testovací režim) alebo „stripe"
    provider_ref: Mapped[str | None] = mapped_column(String(100))  # ID karty v Stripe (pm_...)
    is_default: Mapped[bool] = mapped_column(default=False)  # ponúkne sa ako prvá pri platbe
    created_at: Mapped[datetime] = mapped_column(default=clock.now)

    def __str__(self) -> str:
        return self.label

    @property
    def label(self) -> str:
        """Ako kartu ukazujeme používateľovi: „Visa •••• 4242"."""
        return f"{CARD_BRAND_NAMES[self.brand]} •••• {self.last4}"

    @property
    def is_expired(self) -> bool:
        """Karta platí do konca mesiaca uvedeného na nej."""
        today = clock.today()
        return (self.exp_year, self.exp_month) < (today.year, today.month)


class Notification(Base):
    """Správa v účte používateľa (notifikacie.html). Vytvára ju services/notify.py."""

    __tablename__ = "notifications"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    category: Mapped[NotificationCategory] = mapped_column(
        _enum(NotificationCategory), default=NotificationCategory.RENTAL
    )
    title: Mapped[str] = mapped_column(String(200))
    body: Mapped[str] = mapped_column(Text)
    is_read: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(default=clock.now)


class InterestRegistration(Base):
    """Formulár registracia-zaujmu.html."""

    __tablename__ = "interest_registrations"

    id: Mapped[int] = mapped_column(primary_key=True)
    renter_kind: Mapped[str] = mapped_column(String(20))  # obyvatel | zastupca
    first_name: Mapped[str] = mapped_column(String(100))
    last_name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255))
    phone: Mapped[str] = mapped_column(String(30))
    birth_date: Mapped[date]
    residence: Mapped[str] = mapped_column(String(20))
    street: Mapped[str] = mapped_column(String(200))
    postal_code: Mapped[str] = mapped_column(String(10))
    city: Mapped[str] = mapped_column(String(100), default="Trnava")
    bike_type: Mapped[BikeType] = mapped_column(_enum(BikeType))
    created_at: Mapped[datetime] = mapped_column(default=clock.now)

    def __str__(self) -> str:
        return self.code

    @property
    def code(self) -> str:
        """Číslo žiadosti, ako ho ukazuje web: Z-2026-0001."""
        return f"Z-{clock.to_local(self.created_at).year}-{self.id:04d}"


class NotifySubscription(Base):
    """Formulár „Upozorniť ma" na registracia-zaujmu.html."""

    __tablename__ = "notify_subscriptions"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True)
    created_at: Mapped[datetime] = mapped_column(default=clock.now)


class ContactMessage(Base):
    """Kontaktný formulár na index.html."""

    __tablename__ = "contact_messages"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str | None] = mapped_column(String(200))
    email: Mapped[str] = mapped_column(String(255))
    message: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(default=clock.now)
