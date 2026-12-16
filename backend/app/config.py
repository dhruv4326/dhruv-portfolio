"""Settings, read from the .env file at the project root."""
import os
from pathlib import Path

from dotenv import load_dotenv

BACKEND = Path(__file__).resolve().parents[1]
load_dotenv(BACKEND.parent / ".env")

MODEL = os.getenv("CLAUDE_MODEL", "claude-haiku-5-5")
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "anthropic")  # or "mistral"
MISTRAL_MODEL = os.getenv("MISTRAL_MODEL", "mistral-small-latest")
MISTRAL_URL = "https://api.mistral.ai/v1"
LLM_KEY = "MISTRAL_API_KEY" if LLM_PROVIDER == "mistral" else "ANTHROPIC_API_KEY"
MAX_CALL_SECONDS = int(os.getenv("MAX_CALL_SECONDS", "300"))
PROFILE_PATH = BACKEND / "app" / "profile.md"
DB_PATH = BACKEND / "data" / "messages.db"


def missing(*names: str) -> list[str]:
    return [n for n in names if not os.getenv(n)]
