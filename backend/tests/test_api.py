import sqlite3
from types import SimpleNamespace

from fastapi.testclient import TestClient

from app import tools
from app.main import create_app
from app.prompt import build_prompt
from app.providers.llm import ClaudeLLM


class FakeLLM:
    async def stream(self, system, messages):
        self.system, self.messages = system, messages
        yield "Hello "
        yield "there."


def ask(client, *messages):
    return client.post("/api/chat", json={"messages": [{"role": r, "content": c} for r, c in messages]})


def test_prompt_has_profile_and_no_todo_lines():
    prompt = build_prompt("text")
    assert "Prismberry" in prompt
    assert "TODO" not in prompt


def test_chat_streams_and_starts_with_the_visitor():
    llm = FakeLLM()
    response = ask(TestClient(create_app(llm)), ("assistant", "Hi"), ("user", "Who is Dhruv?"))
    assert response.status_code == 200
    assert '"Hello "' in response.text and "[DONE]" in response.text
    assert llm.messages == [{"role": "user", "content": "Who is Dhruv?"}]


def test_chat_rejects_long_questions():
    assert ask(TestClient(create_app(FakeLLM())), ("user", "a" * 501)).status_code == 422


def test_chat_is_rate_limited():
    client = TestClient(create_app(FakeLLM()))
    codes = [ask(client, ("user", "hi")).status_code for _ in range(31)]
    assert codes[:30] == [200] * 30 and codes[30] == 429


def test_call_token(monkeypatch):
    client = TestClient(create_app(FakeLLM()))
    monkeypatch.delenv("LIVEKIT_URL", raising=False)
    assert client.post("/api/call/token").status_code == 503
    monkeypatch.setenv("LIVEKIT_URL", "wss://example.livekit.cloud")
    monkeypatch.setenv("LIVEKIT_API_KEY", "test-key")
    monkeypatch.setenv("LIVEKIT_API_SECRET", "test-secret-that-is-long-enough-for-hs256")
    body = client.post("/api/call/token").json()
    assert body["url"].startswith("wss://") and body["token"].count(".") == 2


def test_hindi_prompt_and_token_language():
    assert "Devanagari" in build_prompt("voice", "hi")
    assert "Devanagari" not in build_prompt("voice", "en")


def test_message_is_saved(tmp_path, monkeypatch):
    monkeypatch.setattr(tools, "DB_PATH", tmp_path / "messages.db")
    client = TestClient(create_app(FakeLLM()))
    note = {"name": "Asha", "contact": "asha@example.com", "message": "Please call."}
    assert client.post("/api/message", json=note).status_code == 200
    assert client.post("/api/message", json={**note, "name": "   "}).status_code == 422
    rows = sqlite3.connect(tmp_path / "messages.db").execute("SELECT name FROM messages").fetchall()
    assert rows == [("Asha",)]


def test_chat_tool_round_trip():
    """A scripted Claude asks for a tool, then answers; the screen event is passed on in between."""
    tool_use = SimpleNamespace(type="tool_use", id="t1", name="show_project", input={"project_id": "abstractly"})
    turns = [("tool_use", [tool_use], []), ("end_turn", [], ["Here it is."])]
    sent = []

    class Stream:
        def __init__(self, **kwargs):
            sent.append(kwargs["messages"][:])
            self.stop, self.content, self.texts = turns[len(sent) - 1]

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        @property
        async def text_stream(self):
            for text in self.texts:
                yield text

        async def get_final_message(self):
            return SimpleNamespace(stop_reason=self.stop, content=self.content)

    llm = ClaudeLLM(client=SimpleNamespace(messages=SimpleNamespace(stream=Stream)))
    body = ask(TestClient(create_app(llm)), ("user", "Show Abstractly")).text
    assert '{"ui": {"type": "show_project", "id": "abstractly"}}' in body and "Here it is." in body
    assert sent[1][-1]["content"][0]["tool_use_id"] == "t1"


def test_daily_cap_stops_after_the_limit_and_resets_next_day(monkeypatch):
    from app import limits

    cap = limits.DailyCap(2)
    assert cap.allow() and cap.allow()
    assert not cap.allow()
    cap.day = "2000-01-01"  # pretend the stored day is in the past
    assert cap.allow()


def test_show_project_knows_every_frontend_project():
    from pathlib import Path
    import re

    frontend = (Path(__file__).resolve().parents[2] / "frontend" / "src" / "projects.ts").read_text(encoding="utf-8")
    assert set(re.findall(r"id: '([^']+)'", frontend)) == set(tools.PROJECT_IDS)
