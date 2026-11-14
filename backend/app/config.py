from pydantic_settings import BaseSettings, SettingsConfigDict

DEFAULT_SECRET = "dev-only-secret-change-me-in-production"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: str = "development"
    database_url: str = "sqlite:///./bajkuj.db"
    auto_migrate: bool = True  # pri štarte spustí `alembic upgrade head`
    secret_key: str = DEFAULT_SECRET
    cookie_secure: bool = False
    session_days: int = 30
    timezone: str = "Europe/Bratislava"

    # Ochrana prihlásenia: po N neúspešných pokusoch počkať X minút
    login_max_attempts: int = 5
    login_lock_minutes: int = 15

    # Ročný prenájom podľa stránky rezervacia.html
    rental_price_cents: int = 3000
    rental_days: int = 365
    # Nezaplatený prenájom drží bajk najviac toľko dní, potom sa uvoľní
    payment_due_days: int = 7

    # Údaje pre bankový prevod (platba.html)
    bank_recipient: str = "[názov účtu príjemcu]"
    bank_iban: str = "[IBAN]"

    # Ďalšie povolené adresy frontu (napr. iný port pri vývoji). Vlastná adresa servera je povolená vždy.
    cors_origins: list[str] = ["http://localhost:8000", "http://127.0.0.1:8000"]
    serve_frontend: bool = True


settings = Settings()

if settings.environment == "production" and settings.secret_key == DEFAULT_SECRET:
    raise RuntimeError("Na produkcii nastavte SECRET_KEY v .env")
