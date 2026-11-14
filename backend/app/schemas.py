"""Vstupy a výstupy API. Pravidlá validácie zodpovedajú js/validation.js."""

import re
from datetime import UTC, date, datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field, field_validator

from app import clock
from app.models import (
    BikeStatus,
    BikeType,
    NotificationCategory,
    PaymentMethod,
    PaymentStatus,
    RentalStatus,
)

Name = Field(min_length=1, max_length=100)

# SQLite vracia čas bez zóny, PostgreSQL v zóne servera; v databáze je vždy UTC.
# Do prehliadača ide vždy s „+00:00", inak by ho JavaScript považoval za miestny čas
# a „pred 5 min" by bolo o hodinu vedľa.
Timestamp = Annotated[
    datetime, AfterValidator(lambda d: d.astimezone(UTC) if d.tzinfo else d.replace(tzinfo=UTC))
]


def _digits(text: str) -> str:
    return re.sub(r"\D", "", text)


def check_phone(value: str) -> str:
    if not 9 <= len(_digits(value)) <= 12:
        raise ValueError("Zadajte telefónne číslo v tvare +421 900 000 000.")
    return value.strip()


def check_postal(value: str) -> str:
    if not re.fullmatch(r"\d{3} ?\d{2}", value.strip()):
        raise ValueError("Zadajte PSČ v tvare 917 01.")
    return value.strip()


def check_password(value: str) -> str:
    if len(value) < 8 or not re.search(r"\d", value):
        raise ValueError("Heslo musí mať aspoň 8 znakov vrátane čísla.")
    return value


def check_consent(value: bool) -> bool:
    if not value:
        raise ValueError("Na pokračovanie je potrebný váš súhlas.")
    return value


def check_birth_date(value: date) -> date:
    if value >= clock.today():
        raise ValueError("Dátum narodenia musí byť v minulosti.")
    return value


class Out(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# --- Účet ---------------------------------------------------------------


class RegisterIn(BaseModel):
    first_name: str = Name
    last_name: str = Name
    email: EmailStr
    phone: str
    password: str = Field(max_length=200)
    accept_terms: bool
    accept_gdpr: bool

    _phone = field_validator("phone")(check_phone)
    _password = field_validator("password")(check_password)
    _consent = field_validator("accept_terms", "accept_gdpr")(check_consent)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=200)
    remember: bool = False


class SessionStatus(BaseModel):
    logged_in: bool
    first_name: str | None


class UserOut(Out):
    id: int
    email: str
    first_name: str
    last_name: str
    phone: str
    birth_date: date | None
    residence: str | None
    street: str | None
    postal_code: str | None
    city: str


class ProfileUpdate(BaseModel):
    first_name: str | None = Field(None, min_length=1, max_length=100)
    last_name: str | None = Field(None, min_length=1, max_length=100)
    email: EmailStr | None = None
    phone: str | None = None
    birth_date: date | None = None
    residence: Literal["trvaly", "prechodny"] | None = None
    street: str | None = Field(None, max_length=200)
    postal_code: str | None = None

    @field_validator("phone")
    @classmethod
    def _phone(cls, v: str | None) -> str | None:
        return None if v is None else check_phone(v)

    @field_validator("postal_code")
    @classmethod
    def _postal(cls, v: str | None) -> str | None:
        return None if v is None else check_postal(v)

    @field_validator("birth_date")
    @classmethod
    def _birth(cls, v: date | None) -> date | None:
        return None if v is None else check_birth_date(v)


# --- Mapa ---------------------------------------------------------------


class StationOut(BaseModel):
    code: str
    name: str
    address: str | None
    lat: float
    lng: float
    available: int
    available_by_type: dict[BikeType, int]
    distance_m: int | None = None


class BikeOut(BaseModel):
    number: str
    type: BikeType
    status: BikeStatus
    lat: float
    lng: float
    station_code: str | None
    station_name: str | None
    distance_m: int | None = None


# --- Prenájom -----------------------------------------------------------


class RentalCreate(BaseModel):
    bike_type: BikeType
    start_date: date
    accept_terms: bool
    accept_contract: bool

    _consent = field_validator("accept_terms", "accept_contract")(check_consent)

    @field_validator("start_date")
    @classmethod
    def _not_past(cls, v: date) -> date:
        if v < clock.today():
            raise ValueError("Dátum nemôže byť v minulosti.")
        return v


class RentalOut(Out):
    id: int
    code: str
    bike_number: str | None
    bike_type: BikeType
    bike_locked: bool | None
    status: RentalStatus
    start_date: date
    end_date: date
    days_left: int | None
    price_eur: float
    payment_due: date
    variable_symbol: str
    end_reason: str | None
    created_at: Timestamp


class PayIn(BaseModel):
    method: PaymentMethod = PaymentMethod.CARD


class PaymentOut(Out):
    id: int
    code: str
    rental_id: int
    amount_eur: float
    currency: str
    method: PaymentMethod
    status: PaymentStatus
    created_at: Timestamp
    paid_at: Timestamp | None


class BankDetails(BaseModel):
    recipient: str
    iban: str
    variable_symbol: str
    amount_eur: float


class PayResult(BaseModel):
    payment: PaymentOut
    rental: RentalOut
    bank: BankDetails | None = None


class UnlockIn(BaseModel):
    bike_number: str = Field(pattern=r"^\d{4}$")


class LockIn(BaseModel):
    """Kontrolný zoznam zo stránky zamknutie.html – všetky body musia byť splnené."""

    on_stand: bool
    not_blocking_sidewalk: bool
    shackle_closed: bool

    _all = field_validator("on_stand", "not_blocking_sidewalk", "shackle_closed")(check_consent)


class EndRequestIn(BaseModel):
    reason: str = Field(min_length=1, max_length=300)


class NotificationOut(Out):
    id: int
    category: NotificationCategory
    title: str
    body: str
    is_read: bool
    created_at: Timestamp


class OverviewOut(BaseModel):
    """Všetko, čo potrebuje každá stránka účtu naraz (meno v menu, počty, aktuálny prenájom)."""

    user: UserOut
    unread_notifications: int
    unpaid_rentals: int
    rental: RentalOut | None
    last_payment: PaymentOut | None


# --- Verejné formuláre --------------------------------------------------


class InterestIn(BaseModel):
    renter_kind: Literal["obyvatel", "zastupca"]
    first_name: str = Name
    last_name: str = Name
    email: EmailStr
    phone: str
    birth_date: date
    residence: Literal["trvaly", "prechodny"]
    street: str = Field(min_length=1, max_length=200)
    postal_code: str
    bike_type: BikeType
    accept_terms: bool
    accept_gdpr: bool

    _phone = field_validator("phone")(check_phone)
    _postal = field_validator("postal_code")(check_postal)
    _birth = field_validator("birth_date")(check_birth_date)
    _consent = field_validator("accept_terms", "accept_gdpr")(check_consent)


class NotifyIn(BaseModel):
    email: EmailStr


class ContactIn(BaseModel):
    name: str | None = Field(None, max_length=100)
    email: EmailStr
    message: str = Field(min_length=1, max_length=1000)
    consent: bool

    _consent = field_validator("consent")(check_consent)


class Message(BaseModel):
    detail: str


class InterestResult(Message):
    code: str
    created_at: Timestamp
