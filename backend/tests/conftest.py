import os
import tempfile
import pytest

# Force isolated temporary SQLite database & test env BEFORE importing app
_tmp_dir = tempfile.mkdtemp(prefix="infylead_test_")
os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{os.path.join(_tmp_dir, 'test.db')}"
os.environ["APP_ENV"] = "test"
os.environ["REQUIRE_AUTH"] = "false"
os.environ["AUTO_CREATE_TABLES"] = "true"
