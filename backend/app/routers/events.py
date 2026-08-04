import json
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session as DBSession

from .. import models, schemas
from ..database import get_db

router = APIRouter()


@router.post("/events", status_code=201)
def ingest_events(batch: schemas.EventBatchIn, db: DBSession = Depends(get_db)):
    session = db.get(models.Session, batch.session_id)
    if session is None:
        session = models.Session(id=batch.session_id)
        db.add(session)
        db.flush()

    for e in batch.events:
        db.add(
            models.Event(
                session_id=session.id,
                event_type=e.event_type,
                url=e.url,
                title=e.title,
                timestamp=e.timestamp,
                detail=json.dumps(e.detail) if e.detail else None,
            )
        )
    db.commit()
    return {"stored": len(batch.events)}


@router.get("/sessions", response_model=list[schemas.SessionOut])
def list_sessions(db: DBSession = Depends(get_db)):
    rows = (
        db.query(
            models.Session,
            func.count(models.Event.id).label("event_count"),
        )
        .outerjoin(models.Event)
        .group_by(models.Session.id)
        .all()
    )
    return [
        schemas.SessionOut(
            id=s.id, started_at=s.started_at, ended_at=s.ended_at, event_count=count
        )
        for s, count in rows
    ]


@router.get("/sessions/{session_id}/events", response_model=list[schemas.EventOut])
def get_session_events(session_id: UUID, db: DBSession = Depends(get_db)):
    session = db.get(models.Session, session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="session not found")
    return session.events


@router.delete("/sessions/{session_id}", status_code=204)
def delete_session(session_id: UUID, db: DBSession = Depends(get_db)):
    session = db.get(models.Session, session_id)
    if session is not None:
        db.delete(session)  # cascades to events
        db.commit()
    return None
