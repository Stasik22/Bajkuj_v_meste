"""Pripojenie k databáze a základ pre všetky tabuľky (app/models.py)."""

from collections.abc import Iterator
from datetime import datetime

from sqlalchemy import DateTime, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings

_is_sqlite = settings.database_url.startswith("sqlite")

# SQLite štandardne nedovolí použiť spojenie z iného vlákna; FastAPI však
# obsluhuje požiadavky vo viacerých vláknach, preto to pre SQLite povolíme.
engine = create_engine(
    settings.database_url,
    connect_args={"check_same_thread": False} if _is_sqlite else {},
)

# Továreň na „sedenia" s databázou. expire_on_commit=False: po commite môžeme
# objekt ďalej čítať (napr. vrátiť ho ako odpoveď API) bez ďalšieho dotazu.
SessionLocal = sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    """Spoločný predok všetkých tabuliek."""

    # Čas ukladáme so zónou (na PostgreSQL „timestamptz"), vždy v UTC
    type_annotation_map = {datetime: DateTime(timezone=True)}


def get_db() -> Iterator[Session]:
    """Jedno sedenie na jednu požiadavku; po odpovedi sa samo zatvorí.

    Endpointy ho dostanú cez parameter `db: DB` (pozri app/deps.py).
    """
    with SessionLocal() as session:
        yield session
