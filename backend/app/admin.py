"""Administrácia na /admin – správa bajkov, stanovíšť, prenájmov a formulárov.

Prístup majú len používatelia s is_admin = True (vytvorí ich `python -m app.seed --admin ...`).
Každá trieda *Admin nižšie je jedna sekcia v menu administrácie: ktoré stĺpce ukázať,
podľa čoho hľadať a čo sa smie upravovať. Postavené na knižnici sqladmin.
"""

from fastapi import FastAPI
from sqladmin import Admin, ModelView, action
from sqladmin.authentication import AuthenticationBackend
from sqlalchemy import func, select
from starlette.requests import Request
from starlette.responses import RedirectResponse

from app.config import settings
from app.db import SessionLocal, engine
from app.models import (
    Bike,
    ContactMessage,
    InterestRegistration,
    Notification,
    NotifySubscription,
    Payment,
    PaymentCard,
    PaymentStatus,
    Rental,
    Station,
    User,
)
from app.security import verify_password
from app.services.payments import mark_paid, mark_refunded
from app.services.rental_admin import end_rental


class AdminAuth(AuthenticationBackend):
    """Prihlásenie do administrácie – rovnaký e-mail a heslo ako na webe, ale len pre adminov.

    Administrácia má vlastnú session (podpísanú settings.secret_key), nezávislú od webu.
    """

    async def login(self, request: Request) -> bool:
        form = await request.form()
        email = str(form.get("username", "")).lower()
        password = str(form.get("password", ""))
        with SessionLocal() as db:
            user = db.scalar(select(User).where(func.lower(User.email) == email))
            if user and user.is_admin and verify_password(password, user.password_hash):
                request.session["admin_id"] = user.id
                return True
        return False

    async def logout(self, request: Request) -> bool:
        request.session.clear()
        return True

    async def authenticate(self, request: Request) -> bool:
        """Volá sa pri každej stránke administrácie. Odobraté práva admina platia hneď."""
        admin_id = request.session.get("admin_id")
        if not admin_id:
            return False
        with SessionLocal() as db:
            user = db.get(User, admin_id)
            return bool(user and user.is_admin)


class UserAdmin(ModelView, model=User):
    name, name_plural, icon = "Používateľ", "Používatelia", "fa-solid fa-user"
    column_list = [User.id, User.email, User.first_name, User.last_name, User.phone, User.is_admin, User.created_at]
    column_searchable_list = [User.email, User.last_name]
    form_excluded_columns = [User.password_hash, User.rentals]  # odtlačok hesla sa neukazuje ani neupravuje
    can_create = False  # účty si zakladajú používatelia sami (alebo app.seed pre admina)


class StationAdmin(ModelView, model=Station):
    name, name_plural, icon = "Stanovište", "Stanovištia", "fa-solid fa-location-dot"
    column_list = [Station.code, Station.name, Station.address, Station.lat, Station.lng]


class BikeAdmin(ModelView, model=Bike):
    name, name_plural, icon = "Bajk", "Bajky", "fa-solid fa-bicycle"
    column_list = [Bike.number, Bike.type, Bike.status, Bike.is_locked, Bike.station]
    column_searchable_list = [Bike.number]
    column_sortable_list = [Bike.number, Bike.type, Bike.status]


def _selected_ids(request: Request) -> list[int]:
    """ID záznamov, ktoré administrátor označil v zozname (sqladmin ich posiela ako ?pks=1,2,3)."""
    return [int(pk) for pk in request.query_params.get("pks", "").split(",") if pk]


class RentalAdmin(ModelView, model=Rental):
    name, name_plural, icon = "Prenájom", "Prenájmy", "fa-solid fa-key"
    column_list = [Rental.id, Rental.user, Rental.bike, Rental.status, Rental.start_date, Rental.end_date,
                   Rental.handed_over_at, Rental.end_reason]
    column_labels = {Rental.handed_over_at: "Prevzatý", Rental.end_reason: "Dôvod ukončenia"}
    column_details_exclude_list = [Rental.payments]
    form_excluded_columns = [Rental.payments, Rental.created_at]
    column_sortable_list = [Rental.id, Rental.status, Rental.start_date]

    @action(
        name="end_rental",
        label="Ukončiť prenájom",
        confirmation_message="Bajk je vrátený a prenájom sa má ukončiť?",
        add_in_detail=True,
        add_in_list=True,
    )
    async def end_rental_action(self, request: Request) -> RedirectResponse:
        """Po vrátení bajku (žiadosť o ukončenie alebo koniec obdobia): bajk sa uvoľní."""
        with SessionLocal() as db:
            for rental in db.scalars(select(Rental).where(Rental.id.in_(_selected_ids(request)))):
                end_rental(db, rental)  # neukončiteľné (napr. už ukončené) preskočí
            db.commit()
        return RedirectResponse(request.url_for("admin:list", identity=self.identity), status_code=302)


class PaymentAdmin(ModelView, model=Payment):
    name, name_plural, icon = "Platba", "Platby", "fa-solid fa-euro-sign"
    column_list = [Payment.id, Payment.rental, Payment.amount_cents, Payment.method, Payment.status,
                   Payment.provider_ref, Payment.created_at, Payment.paid_at]
    column_labels = {Payment.amount_cents: "Suma (centy)", Payment.provider_ref: "VS / referencia"}
    column_searchable_list = [Payment.provider_ref]
    # Platby sa ručne nemenia – jediná povolená zmena je akcia nižšie
    can_create = can_edit = can_delete = False

    @action(
        name="mark_paid",
        label="Označiť ako zaplatené",
        confirmation_message="Peniaze naozaj prišli na účet?",
        add_in_detail=True,
        add_in_list=True,
    )
    async def mark_paid_action(self, request: Request) -> RedirectResponse:
        """Potvrdenie bankového prevodu: prenájom sa aktivuje a používateľ dostane notifikáciu."""
        with SessionLocal() as db:
            for payment in db.scalars(select(Payment).where(Payment.id.in_(_selected_ids(request)))):
                if payment.status == PaymentStatus.PENDING:  # už zaplatené alebo zrušené preskočíme
                    mark_paid(db, payment)
            db.commit()
        return RedirectResponse(request.url_for("admin:list", identity=self.identity), status_code=302)

    @action(
        name="mark_refunded",
        label="Označiť ako vrátené",
        confirmation_message="Peniaze ste naozaj poslali späť zákazníkovi?",
        add_in_detail=True,
        add_in_list=True,
    )
    async def mark_refunded_action(self, request: Request) -> RedirectResponse:
        """Záznam o vrátení peňazí; zákazník dostane notifikáciu."""
        with SessionLocal() as db:
            for payment in db.scalars(select(Payment).where(Payment.id.in_(_selected_ids(request)))):
                mark_refunded(db, payment)  # nezaplatené platby preskočí
            db.commit()
        return RedirectResponse(request.url_for("admin:list", identity=self.identity), status_code=302)


class CardAdmin(ModelView, model=PaymentCard):
    name, name_plural, icon = "Karta", "Platobné karty", "fa-solid fa-credit-card"
    column_list = [PaymentCard.user_id, PaymentCard.brand, PaymentCard.last4, PaymentCard.exp_month,
                   PaymentCard.exp_year, PaymentCard.holder_name, PaymentCard.provider, PaymentCard.is_default]
    # Karty spravuje len používateľ sám; administrátor ich vidí kvôli podpore
    can_create = can_edit = False


class InterestAdmin(ModelView, model=InterestRegistration):
    name, name_plural, icon = "Záujemca", "Registrácie záujmu", "fa-solid fa-clipboard-list"
    column_list = [
        InterestRegistration.created_at,
        InterestRegistration.first_name,
        InterestRegistration.last_name,
        InterestRegistration.email,
        InterestRegistration.renter_kind,
        InterestRegistration.bike_type,
    ]
    column_searchable_list = [InterestRegistration.email, InterestRegistration.last_name]
    can_export = True  # stiahnutie zoznamu ako CSV


class NotifyAdmin(ModelView, model=NotifySubscription):
    name, name_plural, icon = "Odber", "Odbery „Dajte mi vedieť\"", "fa-solid fa-bell"
    column_list = [NotifySubscription.email, NotifySubscription.created_at]
    can_export = True


class ContactAdmin(ModelView, model=ContactMessage):
    name, name_plural, icon = "Správa", "Kontaktné správy", "fa-solid fa-envelope"
    column_list = [ContactMessage.created_at, ContactMessage.name, ContactMessage.email, ContactMessage.message]


class NotificationAdmin(ModelView, model=Notification):
    name, name_plural, icon = "Notifikácia", "Notifikácie", "fa-solid fa-bell"
    column_list = [Notification.user_id, Notification.category, Notification.title, Notification.is_read, Notification.created_at]


def setup_admin(app: FastAPI) -> None:
    """Pripojí administráciu k aplikácii. Poradie sekcií v menu = poradie nižšie."""
    admin = Admin(
        app,
        engine,
        title="Bajkuj – administrácia",
        authentication_backend=AdminAuth(secret_key=settings.secret_key),
    )
    for view in (
        BikeAdmin,
        StationAdmin,
        RentalAdmin,
        PaymentAdmin,
        CardAdmin,
        UserAdmin,
        InterestAdmin,
        NotifyAdmin,
        ContactAdmin,
        NotificationAdmin,
    ):
        admin.add_view(view)
