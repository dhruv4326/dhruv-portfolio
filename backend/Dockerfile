# One image for both backend services: the API (default command) and the voice agent
# (docker-compose.yml runs it with "python -m app.agent start").
FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PYTHONUTF8=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
COPY scripts ./scripts
# Fetch the agent's model files at build time, so a call does not wait for a download.
RUN python -m app.agent download-files
# Runs as a normal user. data/ holds the visitor messages and is a volume in docker-compose.yml.
RUN useradd --create-home app && mkdir -p data && chown app data
USER app
EXPOSE 8010
# --proxy-headers: Caddy sits in front, so the visitor's real IP (for rate limits) comes from X-Forwarded-For.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8010", "--proxy-headers", "--forwarded-allow-ips", "*"]
