"""In-memory per-visitor limit. Enough for one server process; revisit in phase 5."""
import time
from collections import defaultdict, deque


class RateLimit:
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
