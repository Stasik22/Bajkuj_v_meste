"""Spoločné závislosti endpointov.

Endpoint si ich vypýta typom parametra a FastAPI ich doplní samo:

    def my_rentals(user: CurrentUser, db: DB): ...

  DB          – sedenie s databázou pre túto požiadavku
  CurrentUser – prihlásený používateľ; ak nikto nie je prihlásený, endpoint vráti 401
"""

from typing import Annotated

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import User
from app.security import COOKIE_NAME, Purpose, decode_token, password_fingerprint

DB = Annotated[Session, Depends(get_db)]


def user_from_token(db: Session, token: str, purpose: Purpose = "session") -> User | None:
    """Používateľ z podpísaného tokenu, ak token platí a heslo sa odvtedy nezmenilo."""
    decoded = decode_token(token, purpose)
    if decoded is None:
        return None
    user_id, fingerprint = decoded
    user = db.get(User, user_id)
    if user is None:  # účet medzitým zmazaný
        return None
    # Token vydaný pred zmenou hesla už neplatí (otlačok bez hodnoty = starý prihlasovací token)
    if fingerprint is not None and fingerprint != password_fingerprint(user.password_hash):
        return None
    return user


def user_from_cookie(request: Request, db: Session) -> User | None:
    """Používateľ podľa prihlasovacej cookie, alebo None (bez cookie, neplatná, zmazaný účet)."""
    token = request.cookies.get(COOKIE_NAME)
    return user_from_token(db, token) if token else None


def current_user(request: Request, db: DB) -> User:
    user = user_from_cookie(request, db)
    if user is None:
        # Front pri 401 presmeruje na prihlásenie (js/api.js)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Nie ste prihlásený.")
    return user


CurrentUser = Annotated[User, Depends(current_user)]
