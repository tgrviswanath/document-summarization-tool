from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    SERVICE_NAME: str = "NLP Summarization Service"
    SERVICE_VERSION: str = "1.0.0"
    SERVICE_PORT: int = 8001
    MODEL_NAME: str = "sshleifer/distilbart-cnn-12-6"
    MAX_CHUNK_TOKENS: int = 1024
    CHUNK_OVERLAP: int = 100

    class Config:
        env_file = ".env"


settings = Settings()
