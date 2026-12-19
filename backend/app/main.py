from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    print('=='*25)
    print("FRONTEND : http://localhost:3000")
    print("BACKEND  : http://localhost:8000/health")
    print("SWAGGER  : http://localhost:8000/docs")
    print('=='*25)
    yield


app = FastAPI(title="API Fornecedores", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def health_check():
    return {"status": "ok"}
