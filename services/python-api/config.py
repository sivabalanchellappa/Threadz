from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    environment: str = "development"
    allowed_origins: str = "http://localhost:5173,http://localhost:4173"
    firebase_project_id: str = "threadz-garments"
    model_config = SettingsConfigDict(env_prefix="THREADZ_", env_file=".env", extra="ignore")

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]

@lru_cache
def get_settings() -> Settings:
    return Settings()
