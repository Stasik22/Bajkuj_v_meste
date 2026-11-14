"""Vstupy a výstupy API. Pravidlá validácie zodpovedajú js/validation.js.

Konvencia názvov:
  ...In   – čo posiela front (telo požiadavky); Pydantic ho overí ešte pred endpointom
            a chyby vráti ako 422 so slovenskými textmi (app/errors.py)
  ...Out  – čo API vracia; z databázového objektu sa vytvorí automaticky (from_attributes)

Validátory check_* hádžu ValueError so slovenským textom – ten uvidí používateľ pod poľom.
Rovnaké pravidlá kontroluje aj front, server ich však overuje znova, lebo front sa dá obísť.
"""

import re
from datetime import UTC, date, datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, Field, ValidationInfo, field_validator

from app import clock
from app.models import (
    BikeStatus,
    BikeType,
    CardBrand,
    NotificationCategory,
    PaymentMethod,
    PaymentStatus,
    RentalStatus,
)

# Meno alebo priezvisko: povinné, najviac 100 znakov
Name = Field(min_length=1, max_length=100)

# SQLite vracia čas bez zóny, PostgreSQL v zóne servera; v databáze je vždy UTC.
# Do prehliadača ide vždy s „+00:00", inak by ho JavaScript považoval za miestny čas
# a „pred 5 min" by bolo o hodinu vedľa.
Timestamp = Annotated[
    datetime, AfterValidator(lambda d: d.astimezone(UTC) if d.tzinfo else d.replace(tzinfo=UTC))
]


def _digits(text: str) -> str:
    """Len číslice z textu: „+421 900 123 456" -> „421900123456"."""
    return re.sub(r"\D", "", text)


def check_phone(value: str) -> str:
    """Telefón v ľubovoľnom zápise, ale 9 až 12 číslic (900 123 456 aj +421 900 123 456)."""
    if not 9 <= len(_digits(value)) <= 12:
        raise ValueError("Zadajte telefónne číslo v tvare +421 900 000 000.")
    return value.strip()


def check_postal(value: str) -> str:
    """PSČ „917 01" alebo „91701"."""
    if not re.fullmatch(r"\d{3} ?\d{2}", value.strip()):
        raise ValueError("Zadajte PSČ v tvare 917 01.")
    return value.strip()


def check_password(value: str) -> str:
    if len(value) < 8 or not re.search(r"\d", value):
        raise ValueError("Heslo musí mať aspoň 8 znakov vrátane čísla.")
    return value


def check_consent(value: bool) -> bool:
    """Zaškrtávacie políčko, ktoré musí byť zaškrtnuté (súhlas s podmienkami, GDPR…)."""
    if not value:
        raise ValueError("Na pokračovanie je potrebný váš súhlas.")
    return value


def check_birth_date(value: date) -> date:
    if value >= clock.today():
        raise ValueError("Dátum narodenia musí byť v minulosti.")
    return value


class Out(BaseModel):
    """Základ pre odpovede, ktoré sa skladajú priamo z databázových objektov."""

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
    remember: bool = False  # „Zapamätať" – inak prihlásenie skončí zatvorením prehliadača


class SessionStatus(BaseModel):
    """Odpoveď /api/auth/status – pre hlavičku verejných stránok."""

    logged_in: bool
    first_name: str | None


class ChangePasswordIn(BaseModel):
    """Zmena hesla v profile – treba zadať aj súčasné heslo."""

    current_password: str = Field(min_length=1, max_length=200)
    new_password: str = Field(max_length=200)

    _password = field_validator("new_password")(check_password)


class ForgotPasswordIn(BaseModel):
    """„Zabudli ste heslo?" – e-mail, kam poslať odkaz na obnovenie."""

    email: EmailStr


class ResetPasswordIn(BaseModel):
    """Nové heslo z odkazu v e-maile (token je z adresy odkazu)."""

    token: str = Field(min_length=1, max_length=2000)
    password: str = Field(max_length=200)

    _password = field_validator("password")(check_password)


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
    """Úprava profilu. Posielajú sa len zmenené polia; neposlané polia ostanú, ako boli."""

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
    """Stanovište na mape a počty voľných bajkov podľa typu."""

    code: str
    name: str
    address: str | None
    lat: float
    lng: float
    available: int
    available_by_type: dict[BikeType, int]
    distance_m: int | None = None  # len ak front poslal svoju polohu (lat, lng)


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
    """Rezervácia z rezervacia.html. Konkrétny bajk vyberie server (prvý voľný daného typu)."""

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
    handed_over_at: Timestamp | None  # kedy nájomca bajk prevzal (prvé odomknutie)
    created_at: Timestamp


class PayIn(BaseModel):
    """Spôsob platby z platba.html."""

    method: PaymentMethod = PaymentMethod.CARD
    card_id: int | None = None  # platba uloženou kartou (len pri method = card)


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
    card_label: str | None  # „Visa •••• 4242", ak sa platilo uloženou kartou


class BankDetails(BaseModel):
    """Údaje, ktoré používateľ zadá do bankovej aplikácie pri prevode."""

    recipient: str
    iban: str
    variable_symbol: str
    amount_eur: float


class PayResult(BaseModel):
    """Výsledok platby. Pri prevode obsahuje aj bankové údaje, pri karte je bank = None."""

    payment: PaymentOut
    rental: RentalOut
    bank: BankDetails | None = None


class UnlockIn(BaseModel):
    """Číslo bajku z rámu (4 číslice) – overí sa, že je to naozaj bajk z prenájmu."""

    bike_number: str = Field(pattern=r"^\d{4}$")


class LockIn(BaseModel):
    """Kontrolný zoznam zo stránky zamknutie.html – všetky body musia byť splnené."""

    on_stand: bool
    not_blocking_sidewalk: bool
    shackle_closed: bool

    _all = field_validator("on_stand", "not_blocking_sidewalk", "shackle_closed")(check_consent)


class EndRequestIn(BaseModel):
    """Žiadosť o predčasné ukončenie prenájmu (moj-prenajom.html)."""

    reason: str = Field(min_length=1, max_length=300)


# --- Platobné karty -----------------------------------------------------


class CardIn(BaseModel):
    """Nová karta z karty.html.

    Front pošle len bezpečné údaje, ktoré si zistí z čísla karty v prehliadači (typ,
    posledné 4 číslice). extra="forbid": ak by front omylom poslal aj celé číslo alebo
    CVC, požiadavka sa odmietne (422) a nič sa neuloží.
    """

    model_config = ConfigDict(extra="forbid")

    holder_name: str = Name
    brand: CardBrand
    last4: str = Field(pattern=r"^\d{4}$")
    exp_month: int = Field(ge=1, le=12)
    exp_year: int = Field(ge=2000, le=2100)  # celý rok; front prevedie „28" z MM/RR na 2028
    payment_method_id: str | None = Field(None, max_length=100)  # ID karty zo Stripe (keď bude zapojený)
    make_default: bool = False

    @field_validator("exp_year")
    @classmethod
    def _not_expired(cls, year: int, info: ValidationInfo) -> int:
        """Karta platí do konca mesiaca na nej; chyba sa ukáže pri poli platnosti."""
        month = info.data.get("exp_month")  # None, ak už mesiac sám neprešiel validáciou
        today = clock.today()
        if month and (year, month) < (today.year, today.month):
            raise ValueError("Karta je po dátume platnosti.")
        return year


class CardOut(Out):
    id: int
    brand: CardBrand
    label: str
    last4: str
    exp_month: int
    exp_year: int
    holder_name: str
    is_default: bool
    is_expired: bool
    created_at: Timestamp


class DocumentOut(BaseModel):
    """Položka v zozname dokumentov (dokumenty.html)."""

    id: str
    kind: Literal["contract", "handover", "terms"]
    title: str
    date: date
    status: str  # text štítka: Podpísaná, Podpísaný, Platné
    url: str  # otvorenie dokumentu; pri zmluve a protokole sa dá pridať ?download=true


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
    """Registrácia záujmu (registracia-zaujmu.html) – bez účtu."""

    renter_kind: Literal["obyvatel", "zastupca"]  # obyvateľ sám alebo zákonný zástupca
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
    """Jednoduchá odpoveď s textom pre používateľa."""

    detail: str


class InterestResult(Message):
    """Odpoveď na registráciu záujmu – číslo žiadosti sa ukáže na obrazovke „Ďakujeme"."""

    code: str
    created_at: Timestamp
