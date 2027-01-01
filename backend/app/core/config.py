from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Values come from backend/.env. See .env.example."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:4173"]
    database_url: str = ""
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: SecretStr = SecretStr("")  # skips all access rules; only core/server.py uses it

    web_dir: str = ""  # the finished screens, for the live version only. See docs/go-live.md
    road_path_url: str = "https://routing.openstreetmap.de"  # an OSRM server; used to fit roads to the map


settings = Settings()
