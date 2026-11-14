"""Dokumenty používateľa (dokumenty.html).

  GET /api/me/documents                     zoznam
  GET /api/me/documents/{id}                dokument na zobrazenie a tlač (HTML)
  GET /api/me/documents/{id}?download=true  to isté ako súbor na stiahnutie
"""

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import HTMLResponse
from sqlalchemy import select

from app.deps import DB, CurrentUser
from app.models import Rental
from app.schemas import DocumentOut
from app.services.documents import CONTRACT_STATUSES, contract_html, documents_for, handover_html

router = APIRouter(prefix="/me/documents", tags=["Dokumenty"])

NOT_FOUND = "Dokument neexistuje."


@router.get("", response_model=list[DocumentOut])
def list_documents(user: CurrentUser, db: DB) -> list[DocumentOut]:
    """Obchodné podmienky, zmluvy a protokoly používateľa (najnovšie prenájmy prvé)."""
    rentals = list(db.scalars(
        select(Rental).where(Rental.user_id == user.id).order_by(Rental.created_at.desc())
    ))
    return [DocumentOut(**doc.__dict__) for doc in documents_for(rentals)]


@router.get("/{document_id}", response_class=HTMLResponse)
def get_document(document_id: str, user: CurrentUser, db: DB, download: bool = False) -> HTMLResponse:
    """Dokument ako HTML. ID má tvar „zmluva-12" alebo „protokol-12" (12 = ID prenájmu).

    Cudzí alebo neexistujúci dokument vráti 404.
    """
    kind, _, rental_id = document_id.partition("-")
    rental = db.get(Rental, int(rental_id)) if rental_id.isdigit() else None
    if not rental or rental.user_id != user.id or rental.status not in CONTRACT_STATUSES:
        raise HTTPException(status.HTTP_404_NOT_FOUND, NOT_FOUND)

    if kind == "zmluva":
        html = contract_html(rental)
    elif kind == "protokol" and rental.handed_over_at:
        html = handover_html(rental)
    else:
        raise HTTPException(status.HTTP_404_NOT_FOUND, NOT_FOUND)

    headers = {}
    if download:
        # attachment = prehliadač súbor stiahne namiesto zobrazenia
        headers["Content-Disposition"] = f'attachment; filename="{kind}-{rental.code}.html"'
    return HTMLResponse(html, headers=headers)
