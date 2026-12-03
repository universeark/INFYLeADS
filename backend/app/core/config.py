import os
import secrets
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "INFYLeAD"
    app_env: str = "development"
    port: int = 8000
    database_url: str = "sqlite+aiosqlite:///./data/infylead.db"
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    # Auth & Multi-Tenancy (Fail-Closed by default: SEC-IND-01)
    require_auth: bool = True
    auto_create_tables: bool = False  # Must remain False outside explicit test fixtures; use Alembic
    supabase_url: str = ""
    supabase_publishable_key: str = ""
    supabase_jwt_issuer: str = ""
    supabase_jwt_audience: str = "authenticated"
    auth_signing_secret: str = ""

    # Secret Vault & Webhooks (Required in staging/production; ephemeral only in dev/test)
    vault_master_key: str = ""
    vault_previous_keys: str = ""  # Comma-separated prior keys for rotation
    vault_key_version: str = "k1"
    stripe_webhook_secret: str = ""
    email_webhook_enabled: bool = True
    email_webhook_secret: str = ""
    email_webhook_max_skew_seconds: int = 300

    # AI & Workers
    openai_api_key: str = ""
    anthropic_api_key: str = ""
    gemini_api_key: str = ""
    ollama_base_url: str = "http://127.0.0.1:11434"
    redis_url: str = ""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    def is_dev_or_test(self) -> bool:
        return self.app_env.lower() in ("development", "test")

    def validate_startup_security(self) -> None:
        """Fail closed at startup in non-development environments."""
        if self.is_dev_or_test():
            return
        if self.auto_create_tables:
            raise RuntimeError("SECURITY VIOLATION: AUTO_CREATE_TABLES cannot be true in staging/production; use Alembic.")
        if not self.require_auth:
            raise RuntimeError("SECURITY VIOLATION: REQUIRE_AUTH cannot be false outside development/test.")
        if self.database_url.startswith("sqlite"):
            raise RuntimeError("SECURITY VIOLATION: SQLite is not permitted in staging/production; configure PostgreSQL DATABASE_URL.")
        if not self.redis_url:
            raise RuntimeError("SECURITY VIOLATION: REDIS_URL is required in staging/production for distributed replay protection.")
        if "*" in self.cors_origins:
            raise RuntimeError("SECURITY VIOLATION: Wildcard CORS_ORIGINS is forbidden in staging/production.")
        if not self.vault_master_key or len(self.vault_master_key) < 16:
            raise RuntimeError("SECURITY VIOLATION: VAULT_MASTER_KEY (>=16 chars) is required in staging/production.")
        if self.email_webhook_enabled and not self.email_webhook_secret:
            raise RuntimeError("SECURITY VIOLATION: EMAIL_WEBHOOK_SECRET is required when email webhooks are enabled.")

    def effective_vault_key(self) -> str:
        if self.vault_master_key:
            return self.vault_master_key
        if not self.is_dev_or_test():
            raise RuntimeError("VAULT_MASTER_KEY must be configured in non-development environments.")
        env_key = os.environ.get("_INFY_EPHEMERAL_VAULT_KEY")
        if not env_key:
            env_key = secrets.token_urlsafe(32)
            os.environ["_INFY_EPHEMERAL_VAULT_KEY"] = env_key
        return env_key

    def previous_vault_keys(self) -> list[str]:
        return [k.strip() for k in self.vault_previous_keys.split(",") if k.strip()]

    def effective_auth_secret(self) -> str:
        if self.auth_signing_secret:
            return self.auth_signing_secret
        env_sec = os.environ.get("_INFY_EPHEMERAL_AUTH_SECRET")
        if not env_sec:
            env_sec = secrets.token_urlsafe(32)
            os.environ["_INFY_EPHEMERAL_AUTH_SECRET"] = env_sec
        return env_sec


settings = Settings()
