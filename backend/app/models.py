from datetime import datetime, timezone
from typing import Optional
from sqlmodel import Field, SQLModel, create_engine, Session


class CachedTranscript(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    episode_id: str = Field(index=True, unique=True)
    title: str
    transcript_json: str
    source: str = "rss"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class PodcastIntelligenceCache(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    episode_id: str = Field(index=True, unique=True)
    intelligence_json: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class UserNote(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    episode_id: str = Field(index=True)
    episode_title: str
    timestamp_sec: float = 0.0
    content: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


DATABASE_URL = "sqlite:///./aizen_lora.db"
engine = create_engine(DATABASE_URL, echo=False)


def init_db() -> None:
    SQLModel.metadata.create_all(engine)


def get_session() -> Session:
    return Session(engine)
