from starlette.responses import Response
from starlette.staticfiles import StaticFiles
from starlette.types import Scope


class NoCacheStaticFiles(StaticFiles):
    """HTML/JS/CSS sa pred použitím overí na serveri (ETag), takže po úprave
    webu prehliadač nikdy neukáže starú verziu stránky alebo skriptu."""

    async def get_response(self, path: str, scope: Scope) -> Response:
        response = await super().get_response(path, scope)
        if path.endswith((".html", ".js", ".css")) or path in ("", "."):
            response.headers["Cache-Control"] = "no-cache"
        return response
