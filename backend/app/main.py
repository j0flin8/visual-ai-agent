from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, engine
from .routers import events

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Visual AI Agent — Ingestion API")

# Chrome extensions call this from the background service worker context.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten to chrome-extension://<id> in production
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(events.router)


@app.get("/health")
def health():
    return {"status": "ok"}
