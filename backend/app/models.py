import uuid
from datetime import datetime

from sqlalchemy import Column, DateTime, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from .database import Base


class Session(Base):
    """One monitoring session, started/stopped by the user in the popup."""

    __tablename__ = "sessions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    started_at = Column(DateTime, default=datetime.utcnow)
    ended_at = Column(DateTime, nullable=True)

    events = relationship(
        "Event", back_populates="session", cascade="all, delete-orphan"
    )


class Event(Base):
    """A single tracked activity: click, scroll, navigation, or screenshot."""

    __tablename__ = "events"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id = Column(UUID(as_uuid=True), ForeignKey("sessions.id"), nullable=False)
    event_type = Column(String, nullable=False)  # click | scroll | navigation | screenshot
    url = Column(Text, nullable=True)
    title = Column(Text, nullable=True)
    timestamp = Column(DateTime, nullable=False)
    detail = Column(Text, nullable=True)  # JSON-encoded event-specific payload

    session = relationship("Session", back_populates="events")
