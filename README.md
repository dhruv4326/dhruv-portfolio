# Dhruv's portfolio

Recruiters can type to, or call, an AI assistant that answers questions about Dhruv.

## Setup (once)

```powershell
copy .env.example .env      # then fill in the values
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
cd ..\frontend
npm install
```

## Run (three terminals)

```powershell
cd backend;  .venv\Scripts\python -m uvicorn app.main:app --reload --port 8010
cd backend;  .venv\Scripts\python -m app.agent dev      # needed for calls only
cd frontend; npm run dev                                # open http://localhost:5173
```

Restart the first two after changing `.env`.

The site shows the portfolio only. To show the voice assistant too, create `frontend/.env.local` with `VITE_ENABLE_ASSISTANT=true` and restart `npm run dev` (the backend must be running). To show the resume button, put a PDF without your phone number at `frontend/public/resume.pdf`.

## Build the site

```powershell
cd frontend
npm run build                                   # assistant off
$env:VITE_ENABLE_ASSISTANT="true"; npm run build  # assistant on
docker build -t dhruv-site .                    # then: docker run -p 8080:8080 dhruv-site
```

## Check

```powershell
cd backend
.venv\Scripts\python -m pytest -q                       # offline, free
.venv\Scripts\python -m scripts.run_questions           # paid: writes tests/answers.md
.venv\Scripts\python -m scripts.test_call hi            # paid: spoken test call, needs API and agent running
.venv\Scripts\python -m scripts.messages                # read messages visitors left
```
