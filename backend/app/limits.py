"""In-memory limits. Enough for one server process."""
import time
from collections import defaultdict, deque
from datetime import datetime, timezone


class RateLimit:
    """Per-visitor limit: at most max_calls in a sliding window."""

    def __init__(self, max_calls: int, window_seconds: int):
        self.max_calls, self.window = max_calls, window_seconds
        self.hits: dict[str, deque] = defaultdict(deque)

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        hits = self.hits[key]
        while hits and now - hits[0] > self.window:
            hits.popleft()
        if len(hits) >= self.max_calls:
            return False
        hits.append(now)
        return True


class DailyCap:
    """Site-wide limit: at most max_per_day uses per UTC day, across all visitors. Protects the API credit."""

    def __init__(self, max_per_day: int):
        self.max_per_day = max_per_day
        self.day, self.used = "", 0

    def allow(self) -> bool:
        today = datetime.now(timezone.utc).date().isoformat()
        if today != self.day:
            self.day, self.used = today, 0
        if self.used >= self.max_per_day:
            return False
        self.used += 1
        return True
