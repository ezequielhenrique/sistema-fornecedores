from datetime import date, datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class LoginPayload(BaseModel):
    email: EmailStr
    senha: str


class SessaoUsuarioResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    perfil: Literal["FORNECEDOR", "EQUIPE_COMPRAS"]
    id: int
    nome: str
    email: EmailStr


class RevisaoResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    decisao: str
    motivo: str | None = None
    revisado_em: datetime


class VersaoDocumentoResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: int
    numero_versao: int
    nome_arquivo: str
    enviado_em: datetime
    revisoes: list[RevisaoResponse] = []


class DocumentoPedidoResponse(BaseModel):
    id: int
    tipo_documento: str
    obrigatorio: bool
    status: str
    versoes: list[VersaoDocumentoResponse] = []


class PedidoResumoResponse(BaseModel):
    id: int
    numero_pedido: str
    fornecedor: str
    pais_origem: str
    modal: str
    data_pedido: date
    situacao_geral: str


class PedidoDetalheResponse(PedidoResumoResponse):
    documentos: list[DocumentoPedidoResponse] = []


class UploadVersaoResponse(BaseModel):
    versao_id: int
    numero_versao: int
    status: str


class RevisaoDocumentoPayload(BaseModel):
    decisao: Literal["APROVADO", "REJEITADO"]
    comentario: str | None = Field(default=None, max_length=1000)


class RevisaoDocumentoResponse(BaseModel):
    revisao_id: int
    documento_id: int
    versao_id: int | None = None
    decisao: Literal["APROVADO", "REJEITADO"]
    status_documento: str
    status_pedido: str
    comentario: str | None = None
    revisado_por_id: int
    criado_em: datetime
