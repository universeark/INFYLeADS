import os
from pathlib import Path
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect


def test_alembic_upgrade_downgrade_upgrade(tmp_path: Path):
    db_file = tmp_path / "alembic_test.db"
    sync_url = f"sqlite:///{db_file}"
    cfg = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
    cfg.set_main_option("script_location", str(Path(__file__).resolve().parents[1] / "alembic"))
    cfg.set_main_option("sqlalchemy.url", sync_url)

    # Fresh upgrade
    command.upgrade(cfg, "head")
    engine = create_engine(sync_url)
    tables = set(inspect(engine).get_table_names())
    expected = {
        "users",
        "workspaces",
        "memberships",
        "invitations",
        "companies",
        "prospects",
        "discovery_jobs",
        "sources",
        "enrichment_records",
        "verification_records",
        "deals",
        "tasks",
        "campaigns",
        "inbox_threads",
        "inbox_messages",
        "suppression_list",
        "automations",
        "workflow_executions",
        "approval_requests",
        "integrations",
        "api_credentials",
        "usage_records",
        "audit_logs",
        "activities",
        "subscriptions",
    }
    assert expected.issubset(tables), f"Missing tables: {expected - tables}"
    engine.dispose()

    # Downgrade to base
    command.downgrade(cfg, "base")
    engine2 = create_engine(sync_url)
    remaining = set(inspect(engine2).get_table_names()) - {"alembic_version"}
    assert len(remaining) == 0
    engine2.dispose()

    # Re-upgrade cleanly
    command.upgrade(cfg, "head")


def test_startup_fails_on_missing_tables_and_succeeds_without_create_all(tmp_path: Path):
    import asyncio
    import pytest
    from sqlalchemy.ext.asyncio import create_async_engine
    import app.main as main_mod
    from app.core.config import settings

    empty_db = tmp_path / "empty.db"
    test_engine = create_async_engine(f"sqlite+aiosqlite:///{empty_db}")
    orig_engine = main_mod.engine
    orig_auto = settings.auto_create_tables
    try:
        main_mod.engine = test_engine
        settings.auto_create_tables = False
        with pytest.raises(RuntimeError, match="alembic upgrade head"):
            asyncio.run(main_mod.verify_database_schema())

        # Now migrate with Alembic and verify startup check passes without create_all
        cfg = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
        cfg.set_main_option("script_location", str(Path(__file__).resolve().parents[1] / "alembic"))
        cfg.set_main_option("sqlalchemy.url", f"sqlite:///{empty_db}")
        command.upgrade(cfg, "head")

        asyncio.run(main_mod.verify_database_schema())
    finally:
        asyncio.run(test_engine.dispose())
        main_mod.engine = orig_engine
        settings.auto_create_tables = orig_auto
