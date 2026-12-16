"""Show messages visitors left. Run from backend/: python -m scripts.messages"""
import sqlite3
import sys

from app.config import DB_PATH

sys.stdout.reconfigure(encoding="utf-8")
if not DB_PATH.exists():
    raise SystemExit("No messages yet.")
for at, name, contact, message in sqlite3.connect(DB_PATH).execute("SELECT * FROM messages ORDER BY at"):
    print(f"{at[:16]}  {name} <{contact}>\n  {message}\n")
