"""Heslá a podpísané tokeny (prihlásenie, obnovenie hesla).

Ako funguje prihlásenie:
  1. Heslo sa nikdy neukladá – v databáze je len jeho odtlačok (hash, Argon2).
  2. Po prihlásení dostane prehliadač cookie COOKIE_NAME s podpísaným tokenom (JWT),
     v ktorom je ID používateľa, účel tokenu, dátum platnosti a „otlačok hesla".
  3. Pri každej požiadavke server podpis overí (decode_token). Upravený alebo
     vypršaný token je neplatný, takže sa nedá vydávať za iného používateľa.

Otlačok hesla (password_fingerprint) je krátky výťah z odtlačku hesla. Keď si
používateľ heslo zmení, otlačok sa zmení tiež, a tak naraz prestanú platiť:
  - prihlásenia na ostatných zariadeniach (aj prípadne ukradnutá cookie),
  - už použitý odkaz na obnovenie hesla – funguje teda len raz.
"""

import hashlib
from datetime import UTC, datetime, timedelta
from typing import Literal

import jwt
from pwdlib import PasswordHash

from app.config import settings

COOKIE_NAME = "bajkuj_session"
_ALGORITHM = "HS256"  # podpis tajným kľúčom settings.secret_key
_hasher = PasswordHash.recommended()  # Argon2 – odporúčaný algoritmus na heslá

# Na čo token slúži. Token na obnovu hesla sa tak nedá použiť ako prihlasovacia cookie a naopak.
Purpose = Literal["session", "password_reset"]


def hash_password(password: str) -> str:
    """Odtlačok hesla na uloženie do databázy (každý raz iný vďaka náhodnej soli)."""
    return _hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    """Zhoduje sa zadané heslo s uloženým odtlačkom?"""
    return _hasher.verify(password, password_hash)


def password_fingerprint(password_hash: str) -> str:
    """Krátky výťah z odtlačku hesla; zmení sa pri každej zmene hesla. Heslo z neho zistiť nejde."""
    return hashlib.sha256(password_hash.encode()).hexdigest()[:16]


def create_token(user_id: int, password_hash: str, purpose: Purpose = "session",
                 lifetime: timedelta | None = None) -> str:
    """Podpísaný token. Prihlásenie platí settings.session_days dní, ak nie je určené inak."""
    expires = datetime.now(UTC) + (lifetime or timedelta(days=settings.session_days))
    claims = {"sub": str(user_id), "purpose": purpose, "pwd": password_fingerprint(password_hash), "exp": expires}
    return jwt.encode(claims, settings.secret_key, _ALGORITHM)


def decode_token(token: str, purpose: Purpose = "session") -> tuple[int, str | None] | None:
    """(ID používateľa, otlačok hesla) z platného tokenu daného účelu, inak None.

    Či otlačok sedí s aktuálnym heslom, overí volajúci – ten má prístup k databáze.
    """
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[_ALGORITHM])
        # Staršie prihlasovacie tokeny účel ani otlačok nemajú – berieme ich ako prihlásenie
        if payload.get("purpose", "session") != purpose:
            return None
        return int(payload["sub"]), payload.get("pwd")
    except (jwt.PyJWTError, KeyError, ValueError):
        return None
