# backend/

FastAPI ingestion service + Postgres storage.

## Setup

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt

# Postgres running locally, or:
docker run --name pg-visual-agent -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=visual_ai_agent -p 5432:5432 -d postgres:16

export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/visual_ai_agent"
uvicorn app.main:app --reload --port 8000
```

## Endpoints

| Method | Path                        | Purpose                                  |
|--------|------------------------------|-------------------------------------------|
| POST   | `/events`                    | Ingest a batch of events for a session   |
| GET    | `/sessions`                  | List sessions with event counts          |
| GET    | `/sessions/{id}/events`      | List events for a session                |
| DELETE | `/sessions/{id}`             | Delete a session and its events (consent)|
| GET    | `/health`                    | Liveness check                           |

## Schema

- `sessions(id, started_at, ended_at)`
- `events(id, session_id, event_type, url, title, timestamp, detail)`
  — `detail` is JSON-encoded and holds event-specific data (e.g. a
  base64 screenshot for `event_type="screenshot"`, click target info
  for `event_type="click"`).

## Known simplification

Screenshots are stored inline as base64 in the `events.detail` column
for this assignment's scope. In a production version these should go
to object storage (S3/GCS) with only a URL reference stored in
Postgres — inline base64 in a relational column doesn't scale well
past a demo.
