"""Čas vždy podľa Trnavy, nie podľa servera (ten môže bežať v UTC)."""

from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

from app.config import settings

LOCAL = ZoneInfo(settings.timezone)


def now() -> datetime:
    return datetime.now(UTC)


def local_now() -> datetime:
    return datetime.now(LOCAL)


def today() -> date:
    return local_now().date()


def to_local(moment: datetime) -> datetime:
    if moment.tzinfo is None:  # SQLite vracia čas bez zóny – ukladáme vždy UTC
        moment = moment.replace(tzinfo=UTC)
    return moment.astimezone(LOCAL)
