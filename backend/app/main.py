"""API: text chat (server-sent events) and call tokens. Run: uvicorn app.main:app --reload --port 8010"""
import json
import logging
import os
import uuid
from datetime import timedelta
from typing import Literal

import anthropic
import openai
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import StreamingResponse
from livekit import api
from pydantic import BaseModel, Field

from app.config import LLM_KEY, MAX_CALLS_PER_DAY, MAX_CALLS_PER_HOUR, MAX_CHATS_PER_DAY, SPEECH_KEY, missing
from app.limits import DailyCap, RateLimit
from app.prompt import build_prompt
from app.providers.llm import LLM, make_llm
from app.tools import save_message

log = logging.getLogger("portfolio")


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2000)


class ChatRequest(BaseModel):
    messages: list[Message] = Field(min_length=1, max_length=20)


class Note(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    contact: str = Field(min_length=3, max_length=200)
    message: str = Field(min_length=1, max_length=1000)


def create_app(llm: LLM | None = None) -> FastAPI:
    app = FastAPI(title="Dhruv's portfolio")
    chat_limit, call_limit, note_limit = RateLimit(30, 600), RateLimit(MAX_CALLS_PER_HOUR, 3600), RateLimit(3, 3600)
    chat_cap, call_cap = DailyCap(MAX_CHATS_PER_DAY), DailyCap(MAX_CALLS_PER_DAY)

    def visitor(request: Request) -> str:
        # Behind Caddy, uvicorn runs with --proxy-headers so this is the visitor's IP, not the proxy's.
        return request.client.host if request.client else "unknown"

    @app.get("/api/health")
    def health():
        return {
            "status": "ok",
            "chat_missing": missing(LLM_KEY),
            "call_missing": missing(LLM_KEY, "LIVEKIT_URL", "LIVEKIT_API_KEY", "LIVEKIT_API_SECRET", SPEECH_KEY),
        }

    @app.post("/api/chat")
    async def chat(body: ChatRequest, request: Request):
        nonlocal llm
        messages = [m.model_dump() for m in body.messages]
        while messages and messages[0]["role"] != "user":
            messages.pop(0)
        if not messages or messages[-1]["role"] != "user" or len(messages[-1]["content"]) > 500:
            raise HTTPException(422, "Send a question of up to 500 characters.")
        if not chat_limit.allow(visitor(request)):
            raise HTTPException(429, "Too many questions. Please try again later.")
        if not chat_cap.allow():
            raise HTTPException(429, "The assistant has answered all it can for today. Please email Dhruv instead.")
        if llm is None:
            if missing(LLM_KEY):
                raise HTTPException(503, f"Chat is not set up: {LLM_KEY} is missing.")
            llm = make_llm()

        async def events():
            try:
                async for item in llm.stream(build_prompt("text"), messages):
                    payload = {"ui": item} if isinstance(item, dict) else {"text": item}
                    yield f"data: {json.dumps(payload)}\n\n"
            except (anthropic.APIError, openai.APIError):
                log.exception("chat failed")
                yield f"data: {json.dumps({'error': 'The assistant is unavailable right now.'})}\n\n"
            yield "data: [DONE]\n\n"

        return StreamingResponse(events(), media_type="text/event-stream", headers={"X-Accel-Buffering": "no"})

    @app.post("/api/call/token")
    def call_token(request: Request, lang: Literal["en", "hi"] = "en"):
        names = missing("LIVEKIT_URL", "LIVEKIT_API_KEY", "LIVEKIT_API_SECRET")
        if names:
            raise HTTPException(503, f"Calls are not set up: missing {', '.join(names)}.")
        if not call_limit.allow(visitor(request)):
            raise HTTPException(429, "Call limit reached. Please try again later.")
        if not call_cap.allow():
            raise HTTPException(429, "Calls are full for today. Please use the text chat or email Dhruv.")
        room = f"call-{uuid.uuid4().hex[:12]}"
        token = (
            api.AccessToken(os.environ["LIVEKIT_API_KEY"], os.environ["LIVEKIT_API_SECRET"])
            .with_identity(f"visitor-{uuid.uuid4().hex[:8]}")
            .with_ttl(timedelta(minutes=10))
            .with_attributes({"lang": lang})
            .with_grants(api.VideoGrants(room_join=True, room=room, can_publish_sources=["microphone"]))
            .to_jwt()
        )
        return {"url": os.environ["LIVEKIT_URL"], "token": token}

    @app.post("/api/message")
    def leave_message(body: Note, request: Request):
        if not note_limit.allow(visitor(request)):
            raise HTTPException(429, "Too many messages. Please try again later.")
        result = save_message(body.name, body.contact, body.message)
        if result.startswith("Not saved"):
            raise HTTPException(422, result)
        return {"status": result}

    return app


app = create_app()
