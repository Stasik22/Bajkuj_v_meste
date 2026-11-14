"""Alembic – migrácie databázy. URL berie z app.config (.env), modely z app.models.

Nová migrácia po zmene app/models.py:
    uv run alembic revision --autogenerate -m "popis zmeny"
Skontrolujte vygenerovaný súbor v migrations/versions/ a potom:
    uv run alembic upgrade head      (alebo len reštartujte server)
"""

from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool

from app import models  # noqa: F401 – zaregistruje tabuľky
from app.config import settings
from app.db import Base

config = context.config
config.set_main_option("sqlalchemy.url", settings.database_url)

# Logovanie nastavujeme len pri spustení z príkazového riadku, nie pri štarte servera
if config.config_file_name is not None and config.attributes.get("configure_logger", True):
    fileConfig(config.config_file_name, disable_existing_loggers=False)

target_metadata = Base.metadata
# SQLite nevie ALTER TABLE – batch režim tabuľku prestaví
RENDER_AS_BATCH = settings.database_url.startswith("sqlite")


def run_migrations_offline() -> None:
    """`alembic upgrade head --sql`: vypíše SQL príkazy namiesto ich spustenia."""
    context.configure(
        url=settings.database_url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        render_as_batch=RENDER_AS_BATCH,
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Bežný prípad: pripojí sa k databáze a migrácie vykoná."""
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            render_as_batch=RENDER_AS_BATCH,
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
