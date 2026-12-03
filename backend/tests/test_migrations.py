import os
from pathlib import Path
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect


def test_alembic_upgrade_downgrade_upgrade(tmp_path: Path):
    db_file = tmp_path / "alembic_test.db"
    sync_url = f"sqlite:///{db_file}"
    prev_db_url = os.environ.get("DATABASE_URL")
    os.environ["DATABASE_URL"] = sync_url
    try:
        cfg = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
        cfg.set_main_option("script_location", str(Path(__file__).resolve().parents[1] / "alembic"))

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
    finally:
        if prev_db_url is not None:
            os.environ["DATABASE_URL"] = prev_db_url
        else:
            os.environ.pop("DATABASE_URL", None)
