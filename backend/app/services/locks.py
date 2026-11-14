"""Ovládanie zámkov bicyklov.

Teraz je to len simulácia. Keď bude známy výrobca zámkov, sem príde volanie
jeho API (HTTP požiadavka s ID zámku). Zvyšok aplikácie sa nemení.

Dohoda pre skutočnú implementáciu: ak sa zámok nepodarí ovládnuť (nedostupný,
vybitá batéria, chyba siete), funkcia vyhodí LockError. Endpoint z toho urobí
odpoveď 503 a front ponúkne „Skúsiť znova". Stav v databáze sa vtedy nemení.
"""

import logging

from app.models import Bike

log = logging.getLogger(__name__)


class LockError(Exception):
    """Zámok sa nepodarilo odomknúť alebo zamknúť."""


def unlock(bike: Bike) -> None:
    """Pošle zámku príkaz na odomknutie."""
    log.info("Odomykám bajk %s (simulácia)", bike.number)


def lock(bike: Bike) -> None:
    """Pošle zámku príkaz na zamknutie."""
    log.info("Zamykám bajk %s (simulácia)", bike.number)
