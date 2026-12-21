from fastapi import APIRouter, Depends, HTTPException, File, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.security import verificar_senha
from app.db.models import EquipeCompras, Fornecedor
from app.db.session import get_db
from app.api.schemas import (
    LoginPayload,
    PedidoDetalheResponse,
    PedidoResumoResponse,
    RevisaoDocumentoPayload,
    RevisaoDocumentoResponse,
    SessaoUsuarioResponse,
    UploadVersaoResponse,
)
from app.api.deps import UsuarioAtual, exigir_fornecedor, exigir_compras, obter_usuario_atual
from app.services.documentos import DocumentoService
from app.services.pedidos import PedidoService
from app.services.revisoes import RevisaoService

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


@router.get("/pedidos")
def listar_pedidos(
    usuario: UsuarioAtual = Depends(obter_usuario_atual),
    db: Session = Depends(get_db),
):
    return PedidoService.listar(usuario, db)


@router.get("/pedidos/{pedido_id}")
def detalhar_pedido(
    pedido_id: int,
    usuario: UsuarioAtual = Depends(obter_usuario_atual),
    db: Session = Depends(get_db),
):
    return PedidoService.detalhar(pedido_id, usuario, db)


@router.post("/pedidos/{pedido_id}/documentos/{tipo_documento}/upload")
async def enviar_pdf(
    pedido_id: int,
    tipo_documento: str,
    file: UploadFile = File(...),
    usuario: UsuarioAtual = Depends(exigir_fornecedor),
    db: Session = Depends(get_db),
):
    return await DocumentoService.salvar_versao_pdf(
        pedido_id=pedido_id,
        tipo_documento=tipo_documento,
        file=file,
        usuario=usuario,
        db=db,
    )

@router.get("/versoes/{versao_id}/arquivo")
def baixar_pdf(
    versao_id: int,
    usuario: UsuarioAtual = Depends(obter_usuario_atual),
    db: Session = Depends(get_db),
):
    caminho, nome_arquivo = DocumentoService.obter_arquivo(versao_id, usuario, db)
    return FileResponse(
        path=caminho,
        media_type="application/pdf",
        filename=nome_arquivo,
    )

@router.post(
    "/pedidos/{pedido_id}/documentos/{tipo_documento}/revisar",
    response_model=RevisaoDocumentoResponse,
)
def revisar_documento(
    pedido_id: int,
    tipo_documento: str,
    payload: RevisaoDocumentoPayload,
    usuario: UsuarioAtual = Depends(exigir_compras),
    db: Session = Depends(get_db),
):
    return RevisaoService.registrar_decisao(
        pedido_id=pedido_id,
        tipo_documento=tipo_documento,
        decisao=payload.decisao,
        comentario=payload.comentario,
        usuario=usuario,
        db=db,
    )
