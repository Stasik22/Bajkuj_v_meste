"""Jednotný tvar chýb pre front:

    {"detail": "Text pre používateľa", "fields": {"email": "Zadajte e-mail ..."}}

„fields" je len pri chybách validácie – front podľa neho ukáže chybu pod konkrétnym poľom.
"""

import logging

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

log = logging.getLogger(__name__)

MESSAGES = {
    "missing": "Toto pole je povinné.",
    "string_too_short": "Toto pole je povinné.",
    "string_too_long": "Text je príliš dlhý.",
    "string_pattern_mismatch": "Hodnota nemá správny tvar.",
    "literal_error": "Vyberte jednu z možností.",
    "enum": "Vyberte jednu z možností.",
    "date_from_datetime_parsing": "Zadajte dátum v tvare DD. MM. RRRR.",
    "date_parsing": "Zadajte dátum v tvare DD. MM. RRRR.",
    "date_type": "Zadajte dátum v tvare DD. MM. RRRR.",
    "bool_type": "Neplatná hodnota.",
    "bool_parsing": "Neplatná hodnota.",
}


def _message(error: dict, field: str) -> str:
    kind = error.get("type", "")
    if kind == "value_error":
        if field == "email":
            return "Zadajte e-mail v tvare meno@domena.sk."
        cause = error.get("ctx", {}).get("error")
        return str(cause) if cause else error.get("msg", "").removeprefix("Value error, ")
    return MESSAGES.get(kind, "Neplatná hodnota.")


async def validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
    fields: dict[str, str] = {}
    for error in exc.errors():
        loc = [str(part) for part in error.get("loc", ()) if part not in ("body", "query", "path")]
        name = loc[-1] if loc else "_"
        fields.setdefault(name, _message(error, name))
    detail = "Skontrolujte zvýraznené polia." if set(fields) - {"_"} else "Neplatná požiadavka."
    return JSONResponse({"detail": detail, "fields": fields}, 422)


async def unexpected_error(request: Request, exc: Exception) -> JSONResponse:
    log.exception("Neočakávaná chyba pri %s %s", request.method, request.url.path)
    return JSONResponse(
        {"detail": "Niečo sa pokazilo na našej strane. Skúste to o chvíľu znova."},
        status.HTTP_500_INTERNAL_SERVER_ERROR,
    )


def setup_errors(app: FastAPI) -> None:
    app.add_exception_handler(RequestValidationError, validation_error)
    app.add_exception_handler(Exception, unexpected_error)
