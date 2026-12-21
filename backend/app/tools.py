"""Actions the agent can take, shared by calls and text chat."""
import sqlite3
from datetime import datetime, timezone

from app.config import DB_PATH

# Must match the ids in frontend/src/projects.ts and the Literal in agent.py.
PROJECT_IDS = ["agentiq", "support-agent", "abstractly", "shl-recommender"]

SHOW_PROJECT = (
    "Highlight a project card on the visitor's screen. Use it when you start talking about one project. "
    "agentiq is the work project, support-agent is the PDF question answering system, abstractly is the research paper chatbot, "
    "shl-recommender is the assessment recommender. "
    "Call it before you say anything, then answer once after it returns. Never answer both before and after the call."
)
LEAVE_MESSAGE = (
    "Save a message for Dhruv. Use it only when the visitor asks to leave a message, after they have given "
    "their name, a way to reach them and the message, and have confirmed these are correct."
)


def save_message(name: str, contact: str, message: str) -> str:
    name, contact, message = name.strip()[:100], contact.strip()[:200], message.strip()[:1000]
    if not (name and contact and message):
        return "Not saved: name, contact and message are all needed."
    DB_PATH.parent.mkdir(exist_ok=True)
    db = sqlite3.connect(DB_PATH)
    with db:
        db.execute("CREATE TABLE IF NOT EXISTS messages (at TEXT, name TEXT, contact TEXT, message TEXT)")
        db.execute("INSERT INTO messages VALUES (?, ?, ?, ?)", (datetime.now(timezone.utc).isoformat(), name, contact, message))
    db.close()
    return "Message saved for Dhruv."


def run_tool(name: str, args: dict) -> tuple[str, dict | None]:
    """Returns the result for the model and, when the screen should change, an event for the browser."""
    if name == "show_project" and args.get("project_id") in PROJECT_IDS:
        return "Shown.", {"type": "show_project", "id": args["project_id"]}
    if name == "leave_message":
        return save_message(args.get("name", ""), args.get("contact", ""), args.get("message", "")), None
    return "Unknown tool or argument.", None


def _schema(properties: dict) -> dict:
    return {"type": "object", "properties": properties, "required": list(properties), "additionalProperties": False}


CLAUDE_TOOLS = [
    {"name": "show_project", "description": SHOW_PROJECT, "strict": True,
     "input_schema": _schema({"project_id": {"type": "string", "enum": PROJECT_IDS}})},
    {"name": "leave_message", "description": LEAVE_MESSAGE, "strict": True,
     "input_schema": _schema({k: {"type": "string"} for k in ("name", "contact", "message")})},
]
