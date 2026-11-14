"""Kroky, ktoré robí administrátor (tlačidlá v /admin) – ukončenie prenájmu.

Logika je tu a nie priamo v admin.py, aby sa dala otestovať a neskôr použiť
aj inde (napr. automatické ukončenie po uplynutí roka).
"""

from sqlalchemy.orm import Session

from app.models import BikeStatus, NotificationCategory, Rental, RentalStatus
from app.services.notify import notify

# Ukončiť sa dá len zaplatený prenájom; nezaplatený sa ruší (cancel) alebo sám vyprší
CAN_END = (RentalStatus.ACTIVE, RentalStatus.END_REQUESTED)


def end_rental(db: Session, rental: Rental) -> bool:
    """Ukončí prenájom po vrátení bajku: bajk je znova voľný a zamknutý.

    Vráti False, ak sa prenájom ukončiť nedá (napr. už je ukončený) – nič sa nezmení.
    Necommituje, o uložení rozhoduje volajúci.
    """
    if rental.status not in CAN_END:
        return False
    rental.status = RentalStatus.ENDED
    if rental.bike:
        rental.bike.status = BikeStatus.AVAILABLE
        rental.bike.is_locked = True  # vrátený bajk musí ostať zamknutý na stanovišti
    notify(db, rental.user_id, NotificationCategory.RENTAL, "Prenájom je ukončený",
           f"Prenájom {rental.code} sme ukončili. Ďakujeme, že ste jazdili s nami.")
    return True
