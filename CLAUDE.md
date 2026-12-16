# Voice portfolio

A portfolio that recruiters can call from the browser to ask about Dhruv, in English or Hindi. It also showcases voice-agent skills.

Blueprint (architecture and screen mockup): https://claude.ai/artifact/MYaJaQRddex94PB5b2iK62

## Decisions
- Backend: Python, FastAPI (call token, limits, text chat). Voice agent: LiveKit Agents.
- Frontend: React, TypeScript, Vite.
- LLM: Claude (start with Claude Haiku 5.5), replaceable. Speech-to-text, LLM and text-to-speech each behind a small interface.
- Speech provider: not chosen. Compare Sarvam and Smallest.ai for Hindi quality and price.
- Knowledge: `backend/app/profile.md` in the prompt. No vector database, no MCP server for editing.
- Keys stay on the server, in `.env` (never committed).

## Phases
0. Content: finish the profile and write about 30 recruiter questions.
1. Text agent: FastAPI and Claude streaming, tested against the questions.
2. Text screen, then first call: React chat, then Call and End call through LiveKit (English).
3. Natural call: Hindi, interruption tuning, captions, mute, time limit, latency panel.
4. Agent tools: show a project, open the resume, leave a message.
5. Production: Docker, CI, HTTPS, hosting, rate and cost limits, logs.
6. Improve from the questions it got wrong.

## Current phase
Phases 1 to 4 are coded. Calls tested with real LiveKit and Sarvam in English and Hindi; Claude not yet (API key rejected).
Next: valid Anthropic key, run the 30 questions, try in a browser, then phase 5.

## Pending
- Anthropic API key: needs a Console API key (starts `sk-ant-api`).
- Profile details (the TODO lines in `backend/app/profile.md`): roles, location, joining date, spoken languages, LinkedIn, GitHub, own part in the AgentIQ voice agent, what may be shared about AgentIQ.
- Resume button: needs a resume PDF without the phone number.
- One test call stayed silent after connecting (1 of 4); cause unknown.
- Job match (recruiter pastes a job description): to discuss later.
