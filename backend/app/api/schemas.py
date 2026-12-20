from typing import Literal
from pydantic import BaseModel, ConfigDict, EmailStr


class LoginPayload(BaseModel):
    email: EmailStr
    senha: str


class SessaoUsuarioResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    perfil: Literal["FORNECEDOR", "EQUIPE_COMPRAS"]
    id: int
    nome: str
    email: EmailStr
