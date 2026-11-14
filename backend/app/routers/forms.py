"""Verejné formuláre bez prihlásenia."""

from fastapi import APIRouter, status
from sqlalchemy import select

from app.deps import DB
from app.models import ContactMessage, InterestRegistration, NotifySubscription
from app.schemas import ContactIn, InterestIn, InterestResult, Message, NotifyIn

router = APIRouter(tags=["Formuláre"])


@router.post("/interest", response_model=InterestResult, status_code=status.HTTP_201_CREATED)
def register_interest(data: InterestIn, db: DB) -> InterestResult:
    interest = InterestRegistration(**data.model_dump(exclude={"accept_terms", "accept_gdpr"}))
    db.add(interest)
    db.commit()
    return InterestResult(
        detail="Ďakujeme, váš záujem sme zaregistrovali.",
        code=interest.code,
        created_at=interest.created_at,
    )


@router.post("/notify-me", response_model=Message, status_code=status.HTTP_201_CREATED)
def notify_me(data: NotifyIn, db: DB) -> Message:
    email = data.email.lower()
    if not db.scalar(select(NotifySubscription).where(NotifySubscription.email == email)):
        db.add(NotifySubscription(email=email))
        db.commit()
    return Message(detail="Dáme vám vedieť e-mailom.")


@router.post("/contact", response_model=Message, status_code=status.HTTP_201_CREATED)
def contact(data: ContactIn, db: DB) -> Message:
    db.add(ContactMessage(**data.model_dump(exclude={"consent"})))
    db.commit()
    return Message(detail="Správu sme prijali, ozveme sa vám.")
