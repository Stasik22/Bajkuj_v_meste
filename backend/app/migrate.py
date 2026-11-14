"""Spustenie migrácií databázy priamo z Pythonu (pri štarte servera a v app.seed)."""

from pathlib import Path

from alembic import command
from alembic.config import Config

BACKEND_DIR = Path(__file__).resolve().parents[1]


def migrate() -> None:
    """Ekvivalent `alembic upgrade head` – pripraví alebo aktualizuje tabuľky.

    Bezpečné spúšťať opakovane: už vykonané migrácie Alembic preskočí.
    """
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    # Absolútna cesta, aby migrácie fungovali bez ohľadu na to, odkiaľ server spúšťame
    config.set_main_option("script_location", str(BACKEND_DIR / "migrations"))
    # Nechceme, aby Alembic pri štarte servera prepísal nastavenie logovania
    config.attributes["configure_logger"] = False
    command.upgrade(config, "head")
