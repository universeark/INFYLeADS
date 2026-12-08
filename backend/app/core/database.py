import os
from sqlalchemy import event
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings

# Ensure local data directory exists for SQLite
if settings.database_url.startswith("sqlite"):
    os.makedirs("./data", exist_ok=True)

_engine_kwargs: dict = {"echo": False, "future": True}
if settings.database_url.startswith("postgresql+asyncpg"):
    # PgBouncer / Supabase Transaction Pooler compatibility + health pre-ping
    _engine_kwargs["pool_pre_ping"] = True
    _engine_kwargs["connect_args"] = {"statement_cache_size": 0}

engine = create_async_engine(
    settings.database_url,
    **_engine_kwargs,
)

# Enable WAL mode & foreign keys for SQLite (high-concurrency, zero-Docker)
if settings.database_url.startswith("sqlite"):
    @event.listens_for(engine.sync_engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA journal_mode=WAL;")
        cursor.execute("PRAGMA synchronous=NORMAL;")
        cursor.execute("PRAGMA foreign_keys=ON;")
        cursor.close()

async_session_factory = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


async def get_db():
    async with async_session_factory() as session:
        yield session
