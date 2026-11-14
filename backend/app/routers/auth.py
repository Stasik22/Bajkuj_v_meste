"""Účet: registrácia, prihlásenie, odhlásenie (registracia.html, prihlasenie.html).

Prihlásenie sa drží v HttpOnly cookie – JavaScript ju nevidí, takže ju nemôže
ukradnúť ani prípadný podvrhnutý skript. Podrobnosti v app/security.py.
"""

from datetime import timedelta

from fastapi import APIRouter, HTTPException, Request, Response, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.config import settings
from app.deps import DB, CurrentUser, user_from_cookie
from app.models import User
from app.ratelimit import login_limiter
from app.schemas import LoginIn, RegisterIn, SessionStatus, UserOut
from app.security import COOKIE_NAME, create_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["Účet"])

EMAIL_TAKEN = "Účet s týmto e-mailom už existuje. Prihláste sa."


def set_session(response: Response, user: User, remember: bool) -> None:
    """Prihlási používateľa: pošle prehliadaču cookie s podpísaným tokenom."""
    response.set_cookie(
        COOKIE_NAME,
        create_token(user.id, user.password_hash),
        # S „Zapamätať" cookie prežije zatvorenie prehliadača, inak zanikne s ním
        max_age=int(timedelta(days=settings.session_days).total_seconds()) if remember else None,
        httponly=True,  # JavaScript na stránke k cookie nemá prístup
        secure=settings.cookie_secure,  # na produkcii len cez HTTPS
        samesite="lax",  # cudzie stránky ju pri POST neposielajú (ochrana CSRF)
        path="/",
    )


def find_by_email(db: DB, email: str) -> User | None:
    """Používateľ podľa e-mailu bez ohľadu na veľké a malé písmená."""
    return db.scalar(select(User).where(func.lower(User.email) == email.lower()))


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(data: RegisterIn, db: DB, response: Response) -> User:
    """Vytvorí účet a rovno používateľa prihlási. 409, ak e-mail už niekto používa."""
    if find_by_email(db, data.email):
        raise HTTPException(status.HTTP_409_CONFLICT, EMAIL_TAKEN)
    user = User(
        email=data.email.lower(),
        password_hash=hash_password(data.password),
        first_name=data.first_name.strip(),
        last_name=data.last_name.strip(),
        phone=data.phone,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:  # dve registrácie s rovnakým e-mailom v tej istej chvíli
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, EMAIL_TAKEN)
    set_session(response, user, remember=False)
    return user


@router.post("/login", response_model=UserOut)
def login(data: LoginIn, db: DB, request: Request, response: Response) -> User:
    """Prihlásenie e-mailom a heslom.

    401 pri zlých údajoch – zámerne nehovoríme, či neexistuje e-mail alebo je zlé heslo,
    aby sa nedalo zisťovať, kto má účet. 429 po príliš veľa neúspešných pokusoch.
    """
    client = request.client.host if request.client else "?"
    key = f"{client}|{data.email.lower()}"  # pokusy počítame pre dvojicu IP + e-mail
    if login_limiter.is_blocked(key):
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            f"Príliš veľa neúspešných pokusov. Skúste to znova o {settings.login_lock_minutes} minút.",
        )

    user = find_by_email(db, data.email)
    if not user or not verify_password(data.password, user.password_hash):
        login_limiter.fail(key)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Nesprávny e-mail alebo heslo.")

    login_limiter.reset(key)
    set_session(response, user, data.remember)
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response) -> None:
    """Odhlásenie = zmazanie cookie. Funguje aj pre neprihláseného (nič sa nestane)."""
    response.delete_cookie(COOKIE_NAME, path="/")


@router.get("/status", response_model=SessionStatus)
def session_status(request: Request, db: DB) -> SessionStatus:
    """Pre verejné stránky: je niekto prihlásený? (nikdy nevracia 401)

    Podľa toho hlavička ukáže „Prihlásiť sa" alebo meno používateľa.
    """
    user = user_from_cookie(request, db)
    return SessionStatus(logged_in=user is not None, first_name=user.first_name if user else None)


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser) -> User:
    """Údaje prihláseného používateľa; 401, ak nikto nie je prihlásený."""
    return user
