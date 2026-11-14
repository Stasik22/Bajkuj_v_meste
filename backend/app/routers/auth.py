"""Účet: registrácia, prihlásenie, odhlásenie a obnovenie zabudnutého hesla.

Stránky: registracia.html, prihlasenie.html, nove-heslo.html (odkaz z e-mailu).

Prihlásenie sa drží v HttpOnly cookie – JavaScript ju nevidí, takže ju nemôže
ukradnúť ani prípadný podvrhnutý skript. Podrobnosti v app/security.py.
"""

from datetime import timedelta

from urllib.parse import quote

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request, Response, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.config import settings
from app.deps import DB, CurrentUser, user_from_cookie, user_from_token
from app.models import NotificationCategory, User
from app.ratelimit import LoginLimiter, login_limiter
from app.schemas import ForgotPasswordIn, LoginIn, Message, RegisterIn, ResetPasswordIn, SessionStatus, UserOut
from app.security import COOKIE_NAME, create_token, hash_password, verify_password
from app.services.email import send_email
from app.services.notify import notify

router = APIRouter(prefix="/auth", tags=["Účet"])

EMAIL_TAKEN = "Účet s týmto e-mailom už existuje. Prihláste sa."
RESET_LINK_INVALID = "Odkaz na obnovenie hesla je neplatný alebo už bol použitý. Požiadajte o nový."

# Žiadostí o obnovenie hesla môže byť len pár za sebou – inak by sa dalo niekomu zahltiť schránku
reset_limiter = LoginLimiter()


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


@router.post("/password/forgot", response_model=Message)
def forgot_password(data: ForgotPasswordIn, request: Request, db: DB, background: BackgroundTasks) -> Message:
    """„Zabudli ste heslo?" – pošle na e-mail odkaz na nastavenie nového hesla.

    Odpoveď je rovnaká, či účet existuje alebo nie – inak by sa dalo zisťovať,
    kto je zaregistrovaný. E-mail sa posiela na pozadí, aby ani čas odpovede nič neprezradil.
    """
    client = request.client.host if request.client else "?"
    key = f"{client}|{data.email.lower()}"
    if reset_limiter.is_blocked(key):
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Príliš veľa žiadostí. Skúste to znova neskôr.")
    reset_limiter.fail(key)  # každá žiadosť sa počíta, aj úspešná

    user = find_by_email(db, data.email)
    if user:
        token = create_token(user.id, user.password_hash, purpose="password_reset",
                             lifetime=timedelta(minutes=settings.password_reset_minutes))
        link = f"{settings.public_url}/pages/nove-heslo.html?token={quote(token)}"
        background.add_task(
            send_email,
            user.email,
            "Obnovenie hesla – Bajkuj v meste",
            f"Dobrý deň, {user.first_name},\n\n"
            f"nové heslo si nastavíte na tomto odkaze (platí {settings.password_reset_minutes} minút "
            f"a dá sa použiť len raz):\n{link}\n\n"
            "Ak ste o obnovenie hesla nežiadali, e-mail ignorujte – vaše heslo sa nezmení.",
        )
    return Message(detail="Ak účet s týmto e-mailom existuje, poslali sme naň odkaz na obnovenie hesla.")


@router.post("/password/reset", response_model=UserOut)
def reset_password(data: ResetPasswordIn, db: DB, response: Response, background: BackgroundTasks) -> User:
    """Nastaví nové heslo podľa odkazu z e-mailu a používateľa rovno prihlási.

    Odkaz funguje len raz: po zmene hesla sa zmení otlačok hesla a token prestane platiť.
    Zároveň sa odhlásia všetky ostatné zariadenia.
    """
    user = user_from_token(db, data.token, purpose="password_reset")
    if user is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, RESET_LINK_INVALID)
    user.password_hash = hash_password(data.password)
    notify(db, user.id, NotificationCategory.REQUESTS, "Heslo bolo zmenené",
           "Nové heslo ste si nastavili cez odkaz z e-mailu.")
    db.commit()
    login_limiter.reset_user(user.email)  # po obnovení hesla sa môže hneď prihlásiť
    set_session(response, user, remember=False)
    background.add_task(send_password_changed_email, user.email, user.first_name)
    return user


def send_password_changed_email(email: str, first_name: str) -> None:
    """Upozornenie na zmenu hesla – ak ju nespravil majiteľ účtu, aspoň sa to dozvie."""
    send_email(
        email,
        "Heslo bolo zmenené – Bajkuj v meste",
        f"Dobrý deň, {first_name},\n\nheslo k vášmu účtu bolo práve zmenené. "
        "Ak ste to neboli vy, ihneď nás kontaktujte.",
    )


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser) -> User:
    """Údaje prihláseného používateľa; 401, ak nikto nie je prihlásený."""
    return user
