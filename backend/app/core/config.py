from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
ROOT_DIR = BACKEND_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        # Later files override earlier ones: repo-root .env, then backend/.env
        env_file=(ROOT_DIR / ".env", BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",  # .env is shared with the frontend (VITE_*)
    )

    aws_region: str = "us-east-1"
    bedrock_model_id: str = ""
    s3_bucket_name: str = ""

    # Dev mode: return canned analysis output instead of calling Bedrock
    mock_ai: bool = False

    # Dev mode: save uploads to local_upload_dir instead of S3
    local_storage: bool = False
    local_upload_dir: str = "./uploads"

    # SQLite file. On Lambda use an absolute path under /tmp (ephemeral, see README).
    database_url: str = "sqlite:///./resumelens.db"

    # Resume upload cap in MB. API Gateway -> Lambda carries the file base64-encoded inside a
    # 6 MB payload, so a Lambda deployment must set this to 4 or lower.
    max_upload_mb: int = 5

    # Comma-separated list of allowed origins
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
