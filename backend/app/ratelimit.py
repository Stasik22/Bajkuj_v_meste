"""Ochrana proti hádaniu hesla: po niekoľkých chybných pokusoch sa prihlásenie na chvíľu zablokuje.

Počítadlo je v pamäti procesu – stačí pre jeden server. Pri viacerých
inštanciách ho presuňte do Redisu (rovnaké rozhranie).
"""

import time
from collections import defaultdict, deque
from threading import Lock

from app.config import settings


class LoginLimiter:
    def __init__(self) -> None:
        self._failures: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def _window(self) -> float:
        return settings.login_lock_minutes * 60

    def _prune(self, key: str, now: float) -> deque[float]:
        attempts = self._failures[key]
        while attempts and now - attempts[0] > self._window():
            attempts.popleft()
        return attempts

    def is_blocked(self, key: str) -> bool:
        with self._lock:
            return len(self._prune(key, time.monotonic())) >= settings.login_max_attempts

    def fail(self, key: str) -> None:
        with self._lock:
            now = time.monotonic()
            self._prune(key, now).append(now)

    def reset(self, key: str) -> None:
        with self._lock:
            self._failures.pop(key, None)


login_limiter = LoginLimiter()
