"""Vstupný bod servera – tu sa poskladá celá aplikácia.

Spustenie: uv run uvicorn app.main:app --reload  (z priečinka backend/)

http://localhost:8000          – web (statické HTML z koreňa projektu)
http://localhost:8000/api/docs – dokumentácia API
http://localhost:8000/admin    – administrácia

Poradie skladania: chyby → bezpečnostný middleware → CORS → API endpointy
→ administrácia → statické súbory webu.
"""

import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from app.admin import setup_admin
from app.config import settings
from app.errors import setup_errors
from app.middleware import setup_middleware
from app.migrate import migrate
from app.routers import auth, cards, documents, forms, map, profile, rentals
from app.static import NoCacheStaticFiles

# Koreň projektu (o úroveň vyššie ako backend/) – tam je index.html, css/, js/, pages/
FRONTEND_DIR = Path(__file__).resolve().parents[2]

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Kód pred `yield` beží raz pri štarte servera, po `yield` pri jeho vypnutí."""
    if settings.auto_migrate:
        # Databáza má vždy aktuálne tabuľky bez ručného `alembic upgrade head`
        migrate()
    yield


app = FastAPI(
    title="Bajkuj v meste – API",
    version="0.2.0",
    docs_url="/api/docs",
    redoc_url=None,
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

setup_errors(app)  # slovenské chyby v jednotnom tvare (app/errors.py)
setup_middleware(app)  # CSRF a bezpečnostné hlavičky (app/middleware.py)
# CORS: ktoré iné adresy webu smú volať API aj s prihlasovacou cookie
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Content-Type"],
)

# Všetky endpointy sú pod /api, napr. auth.router s prefixom /auth → /api/auth/login
for module in (auth, profile, cards, documents, map, rentals, forms):
    app.include_router(module.router, prefix="/api")

setup_admin(app)


@app.get("/api/health", tags=["Systém"])
def health() -> dict[str, str]:
    """Kontrola, či server beží (napr. pre monitoring alebo hosting)."""
    return {"status": "ok"}


if settings.serve_frontend:
    # Len priečinky webu – nie celý koreň, aby sa nedali stiahnuť backend/.env alebo databáza.
    for folder in ("css", "js", "assets", "pages"):
        app.mount(f"/{folder}", NoCacheStaticFiles(directory=FRONTEND_DIR / folder), name=folder)

    @app.get("/", include_in_schema=False)
    @app.get("/index.html", include_in_schema=False)
    def index() -> FileResponse:
        return FileResponse(FRONTEND_DIR / "index.html", headers={"Cache-Control": "no-cache"})
