"""Verejné formuláre bez prihlásenia.

Odoslané údaje si administrátor pozrie v /admin (Registrácie záujmu, Odbery, Kontaktné správy).
"""

from fastapi import APIRouter, status
from sqlalchemy import select

from app.deps import DB
from app.models import ContactMessage, InterestRegistration, NotifySubscription
from app.schemas import ContactIn, InterestIn, InterestResult, Message, NotifyIn

router = APIRouter(tags=["Formuláre"])


@router.post("/interest", response_model=InterestResult, status_code=status.HTTP_201_CREATED)
def register_interest(data: InterestIn, db: DB) -> InterestResult:
    """Registrácia záujmu o bajk (registracia-zaujmu.html). Vráti číslo žiadosti, napr. Z-2026-0001."""
    # Súhlasy len overíme (InterestIn), neukladáme ich – bez nich by sa formulár vôbec neprijal
    interest = InterestRegistration(**data.model_dump(exclude={"accept_terms", "accept_gdpr"}))
    db.add(interest)
    db.commit()  # až po commite má záznam ID, z ktorého sa skladá číslo žiadosti
    return InterestResult(
        detail="Ďakujeme, váš záujem sme zaregistrovali.",
        code=interest.code,
        created_at=interest.created_at,
    )


@router.post("/notify-me", response_model=Message, status_code=status.HTTP_201_CREATED)
def notify_me(data: NotifyIn, db: DB) -> Message:
    """„Upozorniť ma", keď sa registrácia znova otvorí. Rovnaký e-mail sa uloží len raz."""
    email = data.email.lower()
    if not db.scalar(select(NotifySubscription).where(NotifySubscription.email == email)):
        db.add(NotifySubscription(email=email))
        db.commit()
    # Odpoveď je rovnaká aj pre už uložený e-mail – nik tak nezistí, kto sa už prihlásil
    return Message(detail="Dáme vám vedieť e-mailom.")


@router.post("/contact", response_model=Message, status_code=status.HTTP_201_CREATED)
def contact(data: ContactIn, db: DB) -> Message:
    """Kontaktný formulár na hlavnej stránke (index.html)."""
    db.add(ContactMessage(**data.model_dump(exclude={"consent"})))
    db.commit()
    return Message(detail="Správu sme prijali, ozveme sa vám.")
