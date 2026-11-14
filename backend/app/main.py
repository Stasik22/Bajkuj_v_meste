"""Spustenie: uv run uvicorn app.main:app --reload  (z priečinka backend/)

http://localhost:8000          – web (statické HTML z koreňa projektu)
http://localhost:8000/api/docs – dokumentácia API
http://localhost:8000/admin    – administrácia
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
from app.routers import auth, forms, map, profile, rentals
from app.static import NoCacheStaticFiles

FRONTEND_DIR = Path(__file__).resolve().parents[2]

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.auto_migrate:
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

setup_errors(app)
setup_middleware(app)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Content-Type"],
)

for module in (auth, profile, map, rentals, forms):
    app.include_router(module.router, prefix="/api")

setup_admin(app)


@app.get("/api/health", tags=["Systém"])
def health() -> dict[str, str]:
    return {"status": "ok"}


if settings.serve_frontend:
    # Len priečinky webu – nie celý koreň, aby sa nedali stiahnuť backend/.env alebo databáza.
    for folder in ("css", "js", "assets", "pages"):
        app.mount(f"/{folder}", NoCacheStaticFiles(directory=FRONTEND_DIR / folder), name=folder)

    @app.get("/", include_in_schema=False)
    @app.get("/index.html", include_in_schema=False)
    def index() -> FileResponse:
        return FileResponse(FRONTEND_DIR / "index.html", headers={"Cache-Control": "no-cache"})
