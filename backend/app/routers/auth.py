from fastapi import APIRouter, HTTPException, Request, Response, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.config import settings
from app.deps import DB, CurrentUser
from app.models import User
from app.ratelimit import login_limiter
from app.schemas import LoginIn, RegisterIn, SessionStatus, UserOut
from app.security import COOKIE_NAME, create_token, decode_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["Účet"])

EMAIL_TAKEN = "Účet s týmto e-mailom už existuje. Prihláste sa."


def _set_session(response: Response, user: User, remember: bool) -> None:
    response.set_cookie(
        COOKIE_NAME,
        create_token(user.id),
        max_age=settings.session_days * 86400 if remember else None,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        path="/",
    )


def find_by_email(db: DB, email: str) -> User | None:
    return db.scalar(select(User).where(func.lower(User.email) == email.lower()))


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(data: RegisterIn, db: DB, response: Response) -> User:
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
    except IntegrityError:  # dve registrácie v tej istej chvíli
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, EMAIL_TAKEN)
    _set_session(response, user, remember=False)
    return user


@router.post("/login", response_model=UserOut)
def login(data: LoginIn, db: DB, request: Request, response: Response) -> User:
    client = request.client.host if request.client else "?"
    key = f"{client}|{data.email.lower()}"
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
    _set_session(response, user, data.remember)
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response) -> None:
    response.delete_cookie(COOKIE_NAME, path="/")


@router.get("/status", response_model=SessionStatus)
def session_status(request: Request, db: DB) -> SessionStatus:
    """Pre verejné stránky: je niekto prihlásený? (nikdy nevracia 401)"""
    token = request.cookies.get(COOKIE_NAME)
    user_id = decode_token(token) if token else None
    user = db.get(User, user_id) if user_id else None
    return SessionStatus(logged_in=user is not None, first_name=user.first_name if user else None)


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser) -> User:
    return user
