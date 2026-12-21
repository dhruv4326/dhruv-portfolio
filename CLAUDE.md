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

## Frontend: portfolio website (current focus)
The frontend is now Dhruv's portfolio site (dhruvsaini.in). The voice assistant is built but hidden.
- Design: cream `#FFFFEB`, near-black `#1A1A1A`, dark green `#034F46`, lavender `#F0D7FF`, orange `#FFA946` (small accents). EB Garamond headings, Figtree body, loaded from Google Fonts in `index.html`. Plain CSS in `src/styles.css`, no UI library. Style reference: the Wispr Flow landing page (style only; none of its text, logos or images are used).
- Look: full-width dark and green bands with very large rounded corners, pill tags, slightly tilted labels, outlined lavender buttons, giant "Dhruv" in the footer. The hero is an SVG ribbon of text moving along a curve into a sound-wave pill (messy question left, clean answer right). It stops moving under `prefers-reduced-motion`. Later the pill becomes the call button.
- Skills band: a curved row of tilted tool tiles (icons from the `simple-icons` dev dependency, only the ones used are bundled; Pinecone, LlamaIndex and LiteLLM have no icon, so they appear only in the pill list) next to a phone-style panel that walks through the AgentIQ pipeline. Code: `components/StackArc.tsx` and `Sections.tsx`. On screens under 900 px the tiles wrap into a grid.
- All text is in `src/content.ts` (only facts Dhruv supplied; no invented numbers, testimonials or client logos). AgentIQ is shown without screenshots, client names, ticket numbers or internal details.
- Setting: `VITE_ENABLE_ASSISTANT=true` shows `components/AssistantSection.tsx` (call, chat, timings, leave a message). Default is off. It is lazy-loaded, so when off, `livekit-client` is not downloaded and no `/api` call is made. Set it in `frontend/.env.local` (see `frontend/.env.example`); in Docker use the build argument of the same name.
- Project ids in `src/projects.ts` must match `PROJECT_IDS` in `backend/app/tools.py` (`agentiq`, `support-agent`, `abstractly`). `shl-recommender` is new on the site and unknown to the backend until `PROJECT_IDS` is updated. The assistant's `show_project` adds the class `shown` to the element with that id (the AgentIQ section or a project card).
- Resume button: appears only when `frontend/public/resume.pdf` exists at build time (`vite.config.ts`). The PDF must not contain the phone number.
- Deployment: `frontend/Dockerfile` builds the site and serves `dist` with Caddy on Railway's `PORT` (`frontend/Caddyfile`). The image has not been built yet (Docker was not running).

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
The frontend has been turned into the portfolio website; the assistant is hidden behind `VITE_ENABLE_ASSISTANT`. Checked at 375, 768 and 1440 px; `npm run build` passes with the assistant off and on.
Next: put the site online (Railway), then "voice agent later": valid Anthropic key, run the 30 questions, try in a browser, switch the assistant on (turn the hero pill into the call button, add `shl-recommender` to `PROJECT_IDS`), then phase 5 for the backend.

## Pending
- Anthropic API key: needs a Console API key (starts `sk-ant-api`).
- Profile details (the TODO lines in `backend/app/profile.md`): roles, location, joining date, spoken languages, LinkedIn, GitHub, own part in the AgentIQ voice agent, what may be shared about AgentIQ.
- Resume button: needs a resume PDF without the phone number.
- One test call stayed silent after connecting (1 of 4); cause unknown.
- Job match (recruiter pastes a job description): to discuss later.
