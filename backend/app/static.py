"""Servírovanie súborov webu (HTML, CSS, JS, obrázky) zo servera."""

from starlette.responses import Response
from starlette.staticfiles import StaticFiles
from starlette.types import Scope


class NoCacheStaticFiles(StaticFiles):
    """HTML/JS/CSS sa pred použitím overí na serveri (ETag), takže po úprave
    webu prehliadač nikdy neukáže starú verziu stránky alebo skriptu.

    Obrázky a písma sa naďalej cachujú bežne – menia sa zriedka a sú väčšie.
    """

    async def get_response(self, path: str, scope: Scope) -> Response:
        response = await super().get_response(path, scope)
        # "" a "." je koreň priečinka (index.html)
        if path.endswith((".html", ".js", ".css")) or path in ("", "."):
            # no-cache neznamená „neukladaj", ale „pred použitím sa opýtaj servera, či sa súbor zmenil"
            response.headers["Cache-Control"] = "no-cache"
        return response
