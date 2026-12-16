"""Ask the model every question in tests/questions.md and save the answers for review. Uses the paid API.
Run from backend/: python -m scripts.run_questions"""
import asyncio

from app.config import BACKEND, missing
from app.prompt import build_prompt
from app.providers.llm import make_llm


async def main():
    if missing("ANTHROPIC_API_KEY"):
        raise SystemExit("Add ANTHROPIC_API_KEY to .env first.")
    llm, system = make_llm(), build_prompt("text")
    rows = [line.split("|") for line in (BACKEND / "tests" / "questions.md").read_text(encoding="utf-8").splitlines()]
    out = ["# Answers"]
    for cells in rows:
        if len(cells) > 3 and cells[1].strip().isdigit():
            number, question, expected = (c.strip() for c in cells[1:4])
            answer = "".join([t async for t in llm.stream(system, [{"role": "user", "content": question}]) if isinstance(t, str)])
            out.append(f"## {number}. {question}\n\nExpected: {expected}\n\n{answer}")
            print(number, "done")
    (BACKEND / "tests" / "answers.md").write_text("\n\n".join(out) + "\n", encoding="utf-8")


asyncio.run(main())
