from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import UsuarioAtual
from app.api.schemas import RevisaoDocumentoResponse
from app.db.models import DocumentoPedido, Pedido, RevisaoDocumento


class RevisaoService:
    @staticmethod
    def _calcular_situacao_pedido(pedido: Pedido) -> str:
        obrigatorios = [d for d in pedido.documentos if d.obrigatorio]
        if any(d.status == "REJEITADO" for d in obrigatorios):
            return "PENDENTE"
        if obrigatorios and all(d.status == "APROVADO" for d in obrigatorios):
            return "APROVADO"
        if any(d.status == "EM_ANALISE" for d in pedido.documentos):
            return "EM_ANALISE"
        return "PENDENTE"

    @staticmethod
    def registrar_decisao(
        pedido_id: int,
        tipo_documento: str,
        decisao: str,
        comentario: str | None,
        usuario: UsuarioAtual,
        db: Session,
    ) -> RevisaoDocumentoResponse:
        pedido = (
            db.query(Pedido)
            .options(
                joinedload(Pedido.documentos).joinedload(DocumentoPedido.versoes)
            )
            .filter(Pedido.id == pedido_id)
            .first()
        )
        if not pedido:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Pedido não encontrado",
            )

        tipo_norm = tipo_documento.strip().upper()
        doc = next(
            (d for d in pedido.documentos if d.tipo_documento.upper() == tipo_norm),
            None,
        )
        if not doc:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Documento não encontrado no pedido",
            )

        decisao_norm = decisao.strip().upper()

        if decisao_norm not in {"APROVADO", "REJEITADO"}:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Decisão inválida",
            )

        motivo_limpo = (comentario or "").strip() or None
        if decisao_norm == "REJEITADO" and not motivo_limpo:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Motivo é obrigatório ao rejeitar um documento",
            )

        ultima_versao = max(
            doc.versoes,
            key=lambda v: v.numero_versao,
            default=None,
        )
        if not ultima_versao:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Não é possível revisar um documento sem PDF enviado",
            )

        revisor_id = getattr(usuario, "id", None) or getattr(usuario, "usuario_id", None)

        revisao = RevisaoDocumento(
            versao_id=ultima_versao.id,
            revisor_id=revisor_id,
            decisao=decisao_norm,
            motivo=motivo_limpo,
        )
        db.add(revisao)

        doc.status = decisao_norm

        db.commit()
        db.refresh(revisao)
        db.refresh(doc)

        situacao_pedido = RevisaoService._calcular_situacao_pedido(pedido)

        return RevisaoDocumentoResponse(
            revisao_id=revisao.id,
            documento_id=doc.id,
            versao_id=ultima_versao.id,
            decisao=decisao_norm,
            status_documento=doc.status,
            status_pedido=situacao_pedido,
            comentario=revisao.motivo,
            revisado_por_id=revisao.revisor_id or 0,
            criado_em=revisao.revisado_em,
        )
