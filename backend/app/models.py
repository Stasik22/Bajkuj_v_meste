"""Databázové tabuľky. Hodnoty enumov sú rovnaké ako vo fronte (data-type, data-status).
Po zmene tu vytvorte migráciu: uv run alembic revision --autogenerate -m "popis"
"""

from datetime import date, datetime, timedelta
from enum import StrEnum

from sqlalchemy import Enum, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app import clock
from app.config import settings
from app.db import Base


def _enum(cls: type[StrEnum]) -> Enum:
    return Enum(cls, native_enum=False, length=20, values_callable=lambda e: [m.value for m in e])


class BikeType(StrEnum):
    MESTSKY = "mestsky"
    JUNIORSKY = "juniorsky"
    SENIORSKY = "seniorsky"


class BikeStatus(StrEnum):
    AVAILABLE = "available"
    RENTED = "rented"
    UNAVAILABLE = "unavailable"


class RentalStatus(StrEnum):
    PENDING_PAYMENT = "pending_payment"
    ACTIVE = "active"
    END_REQUESTED = "end_requested"
    ENDED = "ended"
    CANCELLED = "cancelled"
    EXPIRED = "expired"  # nezaplatený do splatnosti


class PaymentStatus(StrEnum):
    PENDING = "pending"
    PAID = "paid"
    FAILED = "failed"
    REFUNDED = "refunded"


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
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    first_name: Mapped[str] = mapped_column(String(100))
    last_name: Mapped[str] = mapped_column(String(100))
    phone: Mapped[str] = mapped_column(String(30))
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
    __tablename__ = "stations"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(20), unique=True)
    name: Mapped[str] = mapped_column(String(200))
    address: Mapped[str | None] = mapped_column(String(200))
    lat: Mapped[float]
    lng: Mapped[float]

    bikes: Mapped[list["Bike"]] = relationship(back_populates="station")

    def __str__(self) -> str:
        return self.name


class Bike(Base):
    __tablename__ = "bikes"

    id: Mapped[int] = mapped_column(primary_key=True)
    number: Mapped[str] = mapped_column(String(10), unique=True, index=True)  # „0009"
    type: Mapped[BikeType] = mapped_column(_enum(BikeType))
    status: Mapped[BikeStatus] = mapped_column(_enum(BikeStatus), default=BikeStatus.AVAILABLE)
    is_locked: Mapped[bool] = mapped_column(default=True)
    lat: Mapped[float]
    lng: Mapped[float]
    station_id: Mapped[int | None] = mapped_column(ForeignKey("stations.id"))

    station: Mapped[Station | None] = relationship(back_populates="bikes")

    def __str__(self) -> str:
        return f"Bajk č. {self.number}"


class Rental(Base):
    __tablename__ = "rentals"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    bike_id: Mapped[int | None] = mapped_column(ForeignKey("bikes.id"))
    bike_type: Mapped[BikeType] = mapped_column(_enum(BikeType))
    status: Mapped[RentalStatus] = mapped_column(_enum(RentalStatus), default=RentalStatus.PENDING_PAYMENT)
    start_date: Mapped[date]
    end_date: Mapped[date]
    price_cents: Mapped[int]
    end_reason: Mapped[str | None] = mapped_column(String(300))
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
        return f"{clock.to_local(self.created_at).year}{self.id:06d}"

    @property
    def payment_due(self) -> date:
        return clock.to_local(self.created_at).date() + timedelta(days=settings.payment_due_days)

    @property
    def days_left(self) -> int | None:
        if self.status not in (RentalStatus.ACTIVE, RentalStatus.END_REQUESTED):
            return None
        start = max(self.start_date, clock.today())
        return max(0, (self.end_date - start).days + 1)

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
    __tablename__ = "payments"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    rental_id: Mapped[int] = mapped_column(ForeignKey("rentals.id"), index=True)
    amount_cents: Mapped[int]
    currency: Mapped[str] = mapped_column(String(3), default="EUR")
    method: Mapped[PaymentMethod] = mapped_column(_enum(PaymentMethod), default=PaymentMethod.CARD)
    status: Mapped[PaymentStatus] = mapped_column(_enum(PaymentStatus), default=PaymentStatus.PENDING)
    provider: Mapped[str] = mapped_column(String(20))  # „dev", „stripe", „bank"
    provider_ref: Mapped[str | None] = mapped_column(String(100))
    created_at: Mapped[datetime] = mapped_column(default=clock.now)
    paid_at: Mapped[datetime | None]

    rental: Mapped[Rental] = relationship(back_populates="payments")

    def __str__(self) -> str:
        return self.code

    @property
    def code(self) -> str:
        return f"PL-{clock.to_local(self.created_at).year}-{self.id:05d}"

    @property
    def amount_eur(self) -> float:
        return self.amount_cents / 100


class Notification(Base):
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
