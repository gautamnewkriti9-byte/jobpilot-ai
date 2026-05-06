from pydantic_settings import BaseSettings
from typing import List

class Settings(BaseSettings):
    ENVIRONMENT: str = "development"
    SECRET_KEY: str = "supersecretkey_change_in_production"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    DATABASE_URL: str = "postgresql+asyncpg://jobpilot:jobpilot_secret@localhost:5432/jobpilot"
    REDIS_URL: str = "redis://localhost:6379"
    ALLOWED_ORIGINS: List[str] = ["http://localhost:3000"]
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o"
    UPLOAD_DIR: str = "uploads"
    MAX_FILE_SIZE: int = 5 * 1024 * 1024
    ALLOWED_FILE_TYPES: List[str] = [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ]
    LINKEDIN_SCRAPE_ENABLED: bool = True
    INDEED_SCRAPE_ENABLED: bool = True
    NAUKRI_SCRAPE_ENABLED: bool = True
    FOUNDIT_SCRAPE_ENABLED: bool = True
    PLAYWRIGHT_HEADLESS: bool = True
    PLAYWRIGHT_TIMEOUT: int = 30000

    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
