"""Ovládanie zámkov bicyklov.

Teraz je to len simulácia. Keď bude známy výrobca zámkov, sem príde volanie
jeho API (HTTP požiadavka s ID zámku). Zvyšok aplikácie sa nemení.
"""

import logging

from app.models import Bike

log = logging.getLogger(__name__)


class LockError(Exception):
    pass


def unlock(bike: Bike) -> None:
    log.info("Odomykám bajk %s (simulácia)", bike.number)


def lock(bike: Bike) -> None:
    log.info("Zamykám bajk %s (simulácia)", bike.number)
