"""Čas vždy podľa Trnavy, nie podľa servera (ten môže bežať v UTC).

Pravidlo: do databázy ukladáme UTC (now), používateľovi ukazujeme miestny čas
(local_now, today, to_local). Inak by napr. prenájom vytvorený o 0:30 mal
v čísle predchádzajúci deň alebo rok.
"""

from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

from app.config import settings

LOCAL = ZoneInfo(settings.timezone)


def now() -> datetime:
    """Aktuálny čas v UTC – na ukladanie do databázy."""
    return datetime.now(UTC)


def local_now() -> datetime:
    """Aktuálny čas v Trnave – na texty pre používateľa (napr. „odomkli ste o 14:05")."""
    return datetime.now(LOCAL)


def today() -> date:
    """Dnešný dátum v Trnave – na kontrolu platnosti prenájmu a dátumov vo formulároch."""
    return local_now().date()


def to_local(moment: datetime) -> datetime:
    """Prevedie čas z databázy na miestny čas."""
    if moment.tzinfo is None:  # SQLite vracia čas bez zóny – ukladáme vždy UTC
        moment = moment.replace(tzinfo=UTC)
    return moment.astimezone(LOCAL)
