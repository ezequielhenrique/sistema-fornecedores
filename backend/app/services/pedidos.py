from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import UsuarioAtual
from app.api.schemas import DocumentoPedidoResponse, PedidoDetalheResponse, PedidoResumoResponse, RevisaoResponse, VersaoDocumentoResponse
from app.db.models import DocumentoPedido, Pedido, VersaoDocumento


def situacao_pedido(documentos):
    obrigatorios = [d for d in documentos if d.obrigatorio]

    if not obrigatorios:
        return "APROVADO"
    if all(d.status == "APROVADO" for d in obrigatorios):
        return "APROVADO"
    if any(d.status == "REJEITADO" for d in obrigatorios):
        return "REJEITADO"
    if any(d.status == "PENDENTE" for d in obrigatorios):
        return "PENDENTE"
    return "EM_ANALISE"


class PedidoService:
    @staticmethod
    def obter_autorizado(pedido_id: int, usuario: UsuarioAtual, db: Session) -> Pedido:
        pedido = (
            db.query(Pedido)
            .options(
                joinedload(Pedido.fornecedor),
                joinedload(Pedido.documentos)
                .joinedload(DocumentoPedido.versoes)
                .joinedload(VersaoDocumento.revisoes),
            )
            .filter(Pedido.id == pedido_id)
            .first()
        )
        if not pedido:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Pedido não encontrado",
            )
        if usuario.perfil == "FORNECEDOR" and pedido.fornecedor_id != usuario.usuario_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Acesso negado a este pedido",
            )
        return pedido

    @classmethod
    def serializar_resumo(cls, pedido: Pedido) -> PedidoResumoResponse:
        return PedidoResumoResponse(
            id=pedido.id,
            numero_pedido=pedido.numero_pedido,
            fornecedor=pedido.fornecedor.nome,
            pais_origem=pedido.pais_origem,
            modal=pedido.modal,
            data_pedido=pedido.data_pedido,
            situacao_geral=situacao_pedido(pedido.documentos),
        )

    @classmethod
    def serializar_detalhe(cls, pedido: Pedido) -> PedidoDetalheResponse:
        resumo = cls.serializar_resumo(pedido)
        documentos = [
            DocumentoPedidoResponse(
                id=doc.id,
                tipo_documento=doc.tipo_documento,
                obrigatorio=doc.obrigatorio,
                status=doc.status,
                versoes=[
                    VersaoDocumentoResponse(
                        id=v.id,
                        numero_versao=v.numero_versao,
                        nome_arquivo=v.nome_arquivo,
                        enviado_em=v.enviado_em,
                        revisoes=[
                            RevisaoResponse(
                                id=r.id,
                                decisao=r.decisao,
                                motivo=r.motivo,
                                revisado_em=r.revisado_em,
                            )
                            for r in v.revisoes
                        ],
                    )
                    for v in doc.versoes
                ],
            )
            for doc in pedido.documentos
        ]
        return PedidoDetalheResponse(**resumo.model_dump(), documentos=documentos)

    @classmethod
    def listar(cls, usuario: UsuarioAtual, db: Session) -> list[PedidoResumoResponse]:
        query = db.query(Pedido).options(
            joinedload(Pedido.fornecedor),
            joinedload(Pedido.documentos),
        )
        if usuario.perfil == "FORNECEDOR":
            query = query.filter(Pedido.fornecedor_id == usuario.usuario_id)

        pedidos = query.order_by(Pedido.id.asc()).all()
        return [cls.serializar_resumo(p) for p in pedidos]

    @classmethod
    def detalhar(cls, pedido_id: int, usuario: UsuarioAtual, db: Session) -> PedidoDetalheResponse:
        pedido = cls.obter_autorizado(pedido_id, usuario, db)
        return cls.serializar_detalhe(pedido)
