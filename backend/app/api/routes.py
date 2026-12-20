from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.security import verificar_senha
from app.db.models import EquipeCompras, Fornecedor
from app.db.session import get_db
from app.api.schemas import LoginPayload, SessaoUsuarioResponse

router = APIRouter()


@router.post("/auth/login/fornecedor")
def login_fornecedor(payload: LoginPayload, db: Session = Depends(get_db)):

    fornecedor = db.query(Fornecedor).filter(Fornecedor.email == payload.email).first()

    if not fornecedor or not verificar_senha(payload.senha, fornecedor.senha_hash):
        raise HTTPException(status_code=401, detail="Credenciais inválidas")
    
    return SessaoUsuarioResponse(
        perfil="FORNECEDOR",
        id=fornecedor.id,
        nome=fornecedor.nome,
        email=fornecedor.email,
    )


@router.post("/auth/login/compras")
def login_compras(payload: LoginPayload, db: Session = Depends(get_db)):

    membro = db.query(EquipeCompras).filter(EquipeCompras.email == payload.email).first()

    if not membro or not verificar_senha(payload.senha, membro.senha_hash):
        raise HTTPException(status_code=401, detail="Credenciais inválidas")
    
    return SessaoUsuarioResponse(
        perfil="EQUIPE_COMPRAS",
        id=membro.id,
        nome=membro.nome,
        email=membro.email,
    )
