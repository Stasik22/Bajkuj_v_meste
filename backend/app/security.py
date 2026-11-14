"""Heslá a prihlasovací token.

Ako funguje prihlásenie:
  1. Heslo sa nikdy neukladá – v databáze je len jeho odtlačok (hash, Argon2).
  2. Po prihlásení dostane prehliadač cookie COOKIE_NAME s podpísaným tokenom (JWT),
     v ktorom je ID používateľa a dátum platnosti.
  3. Pri každej požiadavke server podpis overí (decode_token). Upravený alebo
     vypršaný token je neplatný, takže sa nedá vydávať za iného používateľa.
"""

from datetime import UTC, datetime, timedelta

import jwt
from pwdlib import PasswordHash

from app.config import settings

COOKIE_NAME = "bajkuj_session"
_ALGORITHM = "HS256"  # podpis tajným kľúčom settings.secret_key
_hasher = PasswordHash.recommended()  # Argon2 – odporúčaný algoritmus na heslá


def hash_password(password: str) -> str:
    """Odtlačok hesla na uloženie do databázy (každý raz iný vďaka náhodnej soli)."""
    return _hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    """Zhoduje sa zadané heslo s uloženým odtlačkom?"""
    return _hasher.verify(password, password_hash)


def create_token(user_id: int) -> str:
    """Podpísaný token pre cookie; platí settings.session_days dní."""
    expires = datetime.now(UTC) + timedelta(days=settings.session_days)
    return jwt.encode({"sub": str(user_id), "exp": expires}, settings.secret_key, _ALGORITHM)


def decode_token(token: str) -> int | None:
    """ID používateľa z tokenu, alebo None, ak je token neplatný, upravený či vypršaný."""
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[_ALGORITHM])
        return int(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        return None
