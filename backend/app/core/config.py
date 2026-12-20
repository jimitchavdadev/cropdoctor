from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "CropDoctor API"
    app_env: str = "development"
    log_level: str = "INFO"
    secret_key: str = "cropdoctor-dev-secret-key-min-32-characters"
    access_token_expire_minutes: int = 60
    algorithm: str = "HS256"

    database_url: str = "postgresql+asyncpg://cropdoctor:cropdoctor_dev@localhost:5412/cropdoctor"
    sync_database_url: str = (
        "postgresql+psycopg2://cropdoctor:cropdoctor_dev@localhost:5412/cropdoctor"
    )
    minio_endpoint: str = "localhost:9012"
    minio_access_key: str = "minioadmin"
    minio_secret_key: str = "minioadmin"
    minio_bucket: str = "cropdoctor-images"
    minio_secure: bool = False
    local_object_store: str = "./minio_data"
    mlflow_tracking_uri: str = "file:./mlruns"
    cors_origins: str = "http://localhost:5102,http://127.0.0.1:5102"

    @field_validator("secret_key")
    @classmethod
    def validate_secret_key(cls, value: str) -> str:
        if len(value) < 32:
            raise ValueError("SECRET_KEY must be at least 32 characters")
        return value

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
