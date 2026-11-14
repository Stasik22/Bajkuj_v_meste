"""Nastavenia aplikácie.

Hodnoty sa berú z premenných prostredia alebo zo súboru backend/.env
(vzor je v .env.example). Názov premennej = názov poľa veľkými písmenami,
napr. `database_url` sa nastaví cez DATABASE_URL.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict

# Kľúč len pre lokálny vývoj. Na produkcii aplikácia s ním odmietne štartovať (pozri nižšie).
DEFAULT_SECRET = "dev-only-secret-change-me-in-production"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # --- Prostredie a databáza ---
    environment: str = "development"  # development | production
    # Lokálne SQLite súbor; na produkcii PostgreSQL, napr. postgresql+psycopg://user:heslo@host/bajkuj
    database_url: str = "sqlite:///./bajkuj.db"
    auto_migrate: bool = True  # pri štarte spustí `alembic upgrade head`

    # --- Prihlásenie ---
    secret_key: str = DEFAULT_SECRET  # podpisuje prihlasovací token (JWT) a session administrácie
    cookie_secure: bool = False  # na HTTPS nastaviť True, cookie potom nejde cez nešifrované spojenie
    session_days: int = 30  # ako dlho platí prihlásenie s „Zapamätať"
    timezone: str = "Europe/Bratislava"  # dátumy a časy pre používateľa sa počítajú v tejto zóne

    # Ochrana prihlásenia: po N neúspešných pokusoch počkať X minút
    login_max_attempts: int = 5
    login_lock_minutes: int = 15
    # Ako dlho platí odkaz na obnovenie hesla z e-mailu
    password_reset_minutes: int = 60

    # --- E-maily ---
    # Verejná adresa webu – z nej sa skladajú odkazy v e-mailoch (bez lomky na konci)
    public_url: str = "http://localhost:8000"
    # Bez SMTP_HOST sa e-maily neposielajú, len vypíšu do logu servera (stačí na vývoj)
    smtp_host: str | None = None
    smtp_port: int = 587  # 587 = STARTTLS (šifrované spojenie), bežné u väčšiny poskytovateľov
    smtp_user: str | None = None
    smtp_password: str | None = None
    mail_from: str = "Bajkuj v meste <[e-mail odosielateľa]>"

    # --- Prenájom ---
    # Ročný prenájom podľa stránky rezervacia.html (sumy sú v centoch, aby nevznikali chyby zaokrúhlenia)
    rental_price_cents: int = 3000
    rental_days: int = 365
    # Nezaplatený prenájom drží bajk najviac toľko dní, potom sa uvoľní
    payment_due_days: int = 7

    # Údaje pre bankový prevod (platba.html)
    bank_recipient: str = "[názov účtu príjemcu]"
    bank_iban: str = "[IBAN]"

    # --- Web ---
    # Ďalšie povolené adresy frontu (napr. iný port pri vývoji). Vlastná adresa servera je povolená vždy.
    cors_origins: list[str] = ["http://localhost:8000", "http://127.0.0.1:8000"]
    serve_frontend: bool = True  # False, ak HTML/JS/CSS servíruje iný server (napr. nginx)


settings = Settings()

# Poistka: s verejne známym kľúčom by si ktokoľvek vedel vyrobiť prihlasovací token.
if settings.environment == "production" and settings.secret_key == DEFAULT_SECRET:
    raise RuntimeError("Na produkcii nastavte SECRET_KEY v .env")
