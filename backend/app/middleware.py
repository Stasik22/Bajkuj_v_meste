"""Bezpečnostné vrstvy okolo každej požiadavky."""

from urllib.parse import urlsplit

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.responses import Response

from app.config import settings

UNSAFE = {"POST", "PUT", "PATCH", "DELETE"}


class SecurityMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        is_api = request.url.path.startswith("/api/")

        # CSRF: zmenu cez API môže poslať len náš web. Cookie má SameSite=Lax,
        # toto je druhá poistka – cudzí web (Origin iný než náš) dostane 403.
        if is_api and request.method in UNSAFE and not _same_origin(request):
            return JSONResponse({"detail": "Požiadavka z cudzej stránky bola zamietnutá."}, 403)

        response = await call_next(request)

        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault("X-Frame-Options", "DENY")
        if is_api:
            # Osobné údaje sa nesmú ukladať do cache prehliadača (ani pri tlačidle Späť po odhlásení)
            response.headers["Cache-Control"] = "no-store"
        return response


def _same_origin(request: Request) -> bool:
    origin = request.headers.get("origin")
    if origin is None:
        # Bez Origin posielajú požiadavky napr. curl alebo testy. Prehliadače ho pri POST posielajú vždy.
        return True
    if origin in settings.cors_origins:
        return True
    return urlsplit(origin).netloc == request.headers.get("host")


def setup_middleware(app: FastAPI) -> None:
    app.add_middleware(SecurityMiddleware)
