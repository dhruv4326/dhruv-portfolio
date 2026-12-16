"""Text LLM used by the chat endpoint. Another provider needs a class with the same stream() method."""
import json
import os
from typing import AsyncIterator, Protocol

import anthropic
import openai

from app.config import LLM_PROVIDER, MISTRAL_MODEL, MISTRAL_URL, MODEL
from app.tools import CLAUDE_TOOLS, run_tool

REFUSAL_REPLY = "I can't help with that. You can ask me about Dhruv's experience, projects or skills."
MAX_TOOL_ROUNDS = 3


class LLM(Protocol):
    def stream(self, system: str, messages: list[dict]) -> AsyncIterator[str | dict]:
        """Yields answer text, and dicts for events the browser should act on."""


class ClaudeLLM:
    def __init__(self, model: str = MODEL, client: anthropic.AsyncAnthropic | None = None):
        self.model = model
        self.client = client or anthropic.AsyncAnthropic()

    async def stream(self, system: str, messages: list[dict]) -> AsyncIterator[str | dict]:
        messages = list(messages)
        for _ in range(MAX_TOOL_ROUNDS):
            async with self.client.messages.stream(
                model=self.model,
                max_tokens=2000,
                output_config={"effort": "low"},  # short factual answers; keeps the wait short
                system=system,
                tools=CLAUDE_TOOLS,
                messages=messages,
            ) as stream:
                async for text in stream.text_stream:
                    yield text
                final = await stream.get_final_message()

            if final.stop_reason == "refusal":
                yield REFUSAL_REPLY
                return
            if final.stop_reason != "tool_use":
                return

            results = []
            for block in final.content:
                if block.type == "tool_use":
                    result, event = run_tool(block.name, block.input)
                    if event:
                        yield event
                    results.append({"type": "tool_result", "tool_use_id": block.id, "content": result})
            messages += [{"role": "assistant", "content": final.content}, {"role": "user", "content": results}]


class MistralLLM:
    """Mistral through its OpenAI-compatible API."""

    def __init__(self, model: str = MISTRAL_MODEL, client: openai.AsyncOpenAI | None = None):
        self.model = model
        self.client = client or openai.AsyncOpenAI(api_key=os.environ["MISTRAL_API_KEY"], base_url=MISTRAL_URL)

    async def stream(self, system: str, messages: list[dict]) -> AsyncIterator[str | dict]:
        messages = [{"role": "system", "content": system}, *messages]
        tools = [
            {"type": "function", "function": {"name": t["name"], "description": t["description"], "parameters": t["input_schema"]}}
            for t in CLAUDE_TOOLS
        ]
        for _ in range(MAX_TOOL_ROUNDS):
            text, calls = "", {}
            stream = await self.client.chat.completions.create(
                model=self.model, max_tokens=1000, messages=messages, tools=tools, stream=True
            )
            async for chunk in stream:
                if not chunk.choices:
                    continue
                delta = chunk.choices[0].delta
                if delta.content:
                    text += delta.content
                    yield delta.content
                for part in delta.tool_calls or []:
                    call = calls.setdefault(part.index, {"id": "", "name": "", "arguments": ""})
                    call["id"] = part.id or call["id"]
                    call["name"] += part.function.name or ""
                    call["arguments"] += part.function.arguments or ""
            if not calls:
                return

            messages.append({"role": "assistant", "content": text, "tool_calls": [
                {"id": c["id"], "type": "function", "function": {"name": c["name"], "arguments": c["arguments"]}}
                for c in calls.values()
            ]})
            for c in calls.values():
                try:
                    result, event = run_tool(c["name"], json.loads(c["arguments"]))
                except (ValueError, AttributeError, TypeError):
                    result, event = "Invalid arguments.", None
                if event:
                    yield event
                messages.append({"role": "tool", "tool_call_id": c["id"], "content": result})


def make_llm() -> LLM:
    return MistralLLM() if LLM_PROVIDER == "mistral" else ClaudeLLM()
