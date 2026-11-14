"""Ochrana proti hádaniu hesla: po niekoľkých chybných pokusoch sa prihlásenie na chvíľu zablokuje.

Pre každý kľúč (IP adresa + e-mail) si pamätáme časy neúspešných pokusov za posledných
settings.login_lock_minutes minút. Ak ich je settings.login_max_attempts alebo viac,
ďalšie prihlásenie sa odmietne, kým najstarší pokus „nevypadne" z okna.

Počítadlo je v pamäti procesu – stačí pre jeden server. Pri viacerých
inštanciách ho presuňte do Redisu (rovnaké rozhranie).
"""

import time
from collections import defaultdict, deque
from threading import Lock

from app.config import settings


class LoginLimiter:
    def __init__(self) -> None:
        # kľúč -> časy neúspešných pokusov (time.monotonic), od najstaršieho
        self._failures: dict[str, deque[float]] = defaultdict(deque)
        # Požiadavky bežia vo viacerých vláknach – zápis do slovníka chránime zámkom
        self._lock = Lock()

    def _window(self) -> float:
        """Dĺžka sledovaného okna v sekundách."""
        return settings.login_lock_minutes * 60

    def _prune(self, key: str, now: float) -> deque[float]:
        """Zahodí pokusy staršie ako okno a vráti tie, ktoré ešte platia."""
        attempts = self._failures[key]
        while attempts and now - attempts[0] > self._window():
            attempts.popleft()
        return attempts

    def is_blocked(self, key: str) -> bool:
        """Je prihlásenie pre tento kľúč dočasne zablokované?"""
        with self._lock:
            return len(self._prune(key, time.monotonic())) >= settings.login_max_attempts

    def fail(self, key: str) -> None:
        """Zaznamená neúspešný pokus."""
        with self._lock:
            now = time.monotonic()
            self._prune(key, now).append(now)

    def reset(self, key: str) -> None:
        """Po úspešnom prihlásení zabudne predchádzajúce chyby."""
        with self._lock:
            self._failures.pop(key, None)

    def reset_user(self, email: str) -> None:
        """Zabudne chyby pre e-mail zo všetkých IP adries (napr. po obnovení hesla)."""
        suffix = f"|{email.lower()}"
        with self._lock:
            for key in [k for k in self._failures if k.endswith(suffix)]:
                del self._failures[key]


login_limiter = LoginLimiter()
