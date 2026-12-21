from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import app.db.models
from app.api.routes import router
from app.db.seed import seed_db
from app.db.session import Base, engine


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    seed_db()

    print("==" * 25)
    print("FRONTEND : http://localhost:3000")
    print("BACKEND  : http://localhost:8000/health")
    print("SWAGGER  : http://localhost:8000/docs")
    print("==" * 25)
    yield


app = FastAPI(title="API Fornecedores", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get(
    "/health",
    tags=["Status"],
    summary="Verificar o status da API",
    description="Confirma que o serviço FastAPI está ativo e respondendo.",
    responses={200: {"description": "Serviço operacional", "content": {"application/json": {"example": {"status": "ok"}}}}},
)
def health_check():
    return {"status": "ok"}


app.include_router(router, prefix="/api")
