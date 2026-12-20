from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import UsuarioAtual
from app.core.config import settings
from app.db.models import VersaoDocumento
from app.services.pedidos import PedidoService
from app.api.schemas import UploadVersaoResponse


class DocumentoService:
    @staticmethod
    async def salvar_versao_pdf(
        pedido_id: int,
        tipo_documento: str,
        file: UploadFile,
        usuario: UsuarioAtual,
        db: Session,
    ) -> dict:
        pedido = PedidoService.obter_autorizado(pedido_id, usuario, db)

        conteudo = await file.read()
        if not conteudo.startswith(b"%PDF-"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Arquivo precisa ser um PDF válido",
            )
        if len(conteudo) > settings.max_pdf_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="PDF excede o tamanho máximo permitido",
            )

        tipo_normalizado = tipo_documento.strip().upper()
        doc = next(
            (d for d in pedido.documentos if d.tipo_documento.upper() == tipo_normalizado),
            None,
        )
        if not doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Documento não encontrado",
            )

        pasta_upload = Path(settings.upload_dir)
        pasta_upload.mkdir(parents=True, exist_ok=True)
        caminho_arquivo = pasta_upload / f"{uuid4()}.pdf"
        caminho_arquivo.write_bytes(conteudo)

        ultima_versao = max((v.numero_versao for v in doc.versoes), default=0)
        proxima_versao = ultima_versao + 1

        versao = VersaoDocumento(
            documento_id=doc.id,
            numero_versao=proxima_versao,
            nome_arquivo=file.filename or "documento.pdf",
            caminho_arquivo=str(caminho_arquivo),
        )
        doc.status = "EM_ANALISE"

        db.add(versao)
        db.commit()
        db.refresh(versao)

        return UploadVersaoResponse(
            versao_id=versao.id,
            numero_versao=proxima_versao,
            status=doc.status,
        )

    @staticmethod
    def obter_arquivo(
        versao_id: int,
        usuario: UsuarioAtual,
        db: Session,
    ) -> tuple[Path, str]:
        versao = (
            db.query(VersaoDocumento)
            .options(joinedload(VersaoDocumento.documento))
            .filter(VersaoDocumento.id == versao_id)
            .first()
        )
        if not versao:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Versão não encontrada",
            )

        PedidoService.obter_autorizado(versao.documento.pedido_id, usuario, db)

        arquivo = Path(versao.caminho_arquivo)
        if not arquivo.exists():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Arquivo PDF não encontrado no disco",
            )

        return arquivo, versao.nome_arquivo
