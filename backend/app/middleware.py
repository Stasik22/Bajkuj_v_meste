"""Bezpečnostné vrstvy okolo každej požiadavky.

Middleware sa spustí pred každým endpointom a po ňom:
  - pred: odmietne zmeny (POST, PATCH…) poslané z cudzej stránky (ochrana CSRF),
  - po:   pridá bezpečnostné hlavičky a zakáže cachovanie odpovedí API.
"""

from urllib.parse import urlsplit

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.responses import Response

from app.config import settings

# Metódy, ktoré niečo menia. GET len číta, preto ho nekontrolujeme.
UNSAFE = {"POST", "PUT", "PATCH", "DELETE"}


class SecurityMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        is_api = request.url.path.startswith("/api/")

        # CSRF: zmenu cez API môže poslať len náš web. Cookie má SameSite=Lax,
        # toto je druhá poistka – cudzí web (Origin iný než náš) dostane 403.
        if is_api and request.method in UNSAFE and not _same_origin(request):
            return JSONResponse({"detail": "Požiadavka z cudzej stránky bola zamietnutá."}, 403)

        response = await call_next(request)

        # Prehliadač nesmie hádať typ súboru (napr. spustiť textový súbor ako skript)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        # Cudzie stránky sa nedozvedia celú adresu, z ktorej používateľ prišiel
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        # Naše stránky sa nedajú vložiť do <iframe> na cudzom webe (ochrana proti clickjackingu)
        response.headers.setdefault("X-Frame-Options", "DENY")
        if is_api:
            # Osobné údaje sa nesmú ukladať do cache prehliadača (ani pri tlačidle Späť po odhlásení)
            response.headers["Cache-Control"] = "no-store"
        return response


def _same_origin(request: Request) -> bool:
    """Prišla požiadavka z nášho webu? (porovná hlavičku Origin s adresou servera)"""
    origin = request.headers.get("origin")
    if origin is None:
        # Bez Origin posielajú požiadavky napr. curl alebo testy. Prehliadače ho pri POST posielajú vždy.
        return True
    if origin in settings.cors_origins:
        return True
    return urlsplit(origin).netloc == request.headers.get("host")


def setup_middleware(app: FastAPI) -> None:
    app.add_middleware(SecurityMiddleware)
