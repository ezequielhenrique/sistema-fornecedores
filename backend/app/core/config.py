from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+psycopg2://moura:fornecedores_pass@db:5432/fornecedores_db"
    upload_dir: str = "/app/uploads"
    max_pdf_bytes: int = 10 * 1024 * 1024    # 10MB

    class Config:
        env_file = ".env"


settings = Settings()
