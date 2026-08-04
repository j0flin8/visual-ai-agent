from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel


class EventIn(BaseModel):
    event_type: str
    url: Optional[str] = None
    title: Optional[str] = None
    timestamp: datetime
    detail: Optional[Dict[str, Any]] = None


class EventBatchIn(BaseModel):
    session_id: UUID
    events: List[EventIn]


class EventOut(BaseModel):
    id: UUID
    event_type: str
    url: Optional[str]
    title: Optional[str]
    timestamp: datetime

    class Config:
        from_attributes = True


class SessionOut(BaseModel):
    id: UUID
    started_at: datetime
    ended_at: Optional[datetime]
    event_count: int

    class Config:
        from_attributes = True
