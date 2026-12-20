from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.db.models import EquipeCompras, Fornecedor
from app.db.session import get_db


class UsuarioAtual:
    def __init__(self, perfil: str, usuario_id: int, nome: str, email: str):
        self.perfil = perfil  # FORNECEDOR | EQUIPE_COMPRAS
        self.usuario_id = usuario_id
        self.nome = nome
        self.email = email


def obter_usuario_atual(
    x_perfil: str = Header(...),
    x_usuario_id: int = Header(...),
    db: Session = Depends(get_db),
) -> UsuarioAtual:
    perfil = x_perfil.upper()

    if perfil == "FORNECEDOR":
        fornecedor = db.query(Fornecedor).filter(Fornecedor.id == x_usuario_id).first()
        if not fornecedor:
            raise HTTPException(status_code=401, detail="Fornecedor inválido")
        
        return UsuarioAtual("FORNECEDOR", fornecedor.id, fornecedor.nome, fornecedor.email)

    if perfil == "EQUIPE_COMPRAS":
        membro = db.query(EquipeCompras).filter(EquipeCompras.id == x_usuario_id).first()
        if not membro:
            raise HTTPException(status_code=401, detail="Usuário de compras inválido")
        
        return UsuarioAtual("EQUIPE_COMPRAS", membro.id, membro.nome, membro.email)

    raise HTTPException(status_code=401, detail="Perfil inválido")


def exigir_fornecedor(usuario: UsuarioAtual = Depends(obter_usuario_atual)) -> UsuarioAtual:
    if usuario.perfil != "FORNECEDOR":
        raise HTTPException(status_code=403, detail="Apenas fornecedor pode executar esta ação")
    
    return usuario


def exigir_compras(usuario: UsuarioAtual = Depends(obter_usuario_atual)) -> UsuarioAtual:
    if usuario.perfil != "EQUIPE_COMPRAS":
        raise HTTPException(status_code=403, detail="Apenas equipe de compras pode executar esta ação")
    
    return usuario
