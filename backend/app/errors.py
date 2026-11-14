"""Jednotný tvar chýb pre front:

    {"detail": "Text pre používateľa", "fields": {"email": "Zadajte e-mail ..."}}

„fields" je len pri chybách validácie – front podľa neho ukáže chybu pod konkrétnym poľom.
Ostatné chyby (napr. 401, 404, 409) majú len „detail" a front ho ukáže ako upozornenie.
"""

import logging

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

log = logging.getLogger(__name__)


class FieldError(Exception):
    """Chyba jedného poľa formulára, ktorú zistí až endpoint (napr. zlé súčasné heslo).

    Front ju ukáže pod daným poľom rovnako ako chyby validácie:
        raise FieldError("current_password", "Súčasné heslo nie je správne.")
    """

    def __init__(self, field: str, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.field = field
        self.message = message
        self.status_code = status_code

# Slovenské texty pre typy chýb, ktoré hlási Pydantic (anglický „type" -> text pre používateľa)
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
    """Text chyby pre jedno pole."""
    kind = error.get("type", "")
    if kind == "value_error":
        # Zlý e-mail hlási knižnica po anglicky – nahradíme ho vlastným textom
        if field == "email":
            return "Zadajte e-mail v tvare meno@domena.sk."
        # Naše validátory (app/schemas.py, check_*) už majú slovenský text v ValueError
        cause = error.get("ctx", {}).get("error")
        return str(cause) if cause else error.get("msg", "").removeprefix("Value error, ")
    return MESSAGES.get(kind, "Neplatná hodnota.")


async def validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
    """Chyby validácie (422) prevedie na {"detail", "fields": {pole: text}}."""
    fields: dict[str, str] = {}
    for error in exc.errors():
        # loc je napr. ("body", "email") – zaujíma nás len názov poľa
        loc = [str(part) for part in error.get("loc", ()) if part not in ("body", "query", "path")]
        name = loc[-1] if loc else "_"  # "_" = chyba celej požiadavky, nie konkrétneho poľa
        fields.setdefault(name, _message(error, name))  # pri viacerých chybách poľa stačí prvá
    detail = "Skontrolujte zvýraznené polia." if set(fields) - {"_"} else "Neplatná požiadavka."
    return JSONResponse({"detail": detail, "fields": fields}, 422)


async def field_error(_: Request, exc: FieldError) -> JSONResponse:
    return JSONResponse({"detail": exc.message, "fields": {exc.field: exc.message}}, exc.status_code)


async def unexpected_error(request: Request, exc: Exception) -> JSONResponse:
    """Neošetrená chyba v kóde: podrobnosti len do logu, používateľ dostane zrozumiteľný text."""
    log.exception("Neočakávaná chyba pri %s %s", request.method, request.url.path)
    return JSONResponse(
        {"detail": "Niečo sa pokazilo na našej strane. Skúste to o chvíľu znova."},
        status.HTTP_500_INTERNAL_SERVER_ERROR,
    )


def setup_errors(app: FastAPI) -> None:
    app.add_exception_handler(RequestValidationError, validation_error)
    app.add_exception_handler(FieldError, field_error)
    app.add_exception_handler(Exception, unexpected_error)
