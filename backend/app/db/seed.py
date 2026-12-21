from datetime import date
from sqlalchemy.orm import Session
from app.core.security import gerar_hash_senha
from app.db.models import DocumentoPedido, EquipeCompras, Fornecedor, Pedido
from app.db.session import SessionLocal
from app.services.rules import TIPOS_DOCUMENTO, documentos_obrigatorios

SENHA_REFERENCIA = "Fornecedor@2026"
SENHA_ALEMANHA = "EuropaAereo#2026"
SENHA_BRASIL = "BrasilTerra$2026"
SENHA_COMPRAS = "ComprasJP#2026"


def seed_db():
    db: Session = SessionLocal()
    try:
        fornecedores_data = [
            (
                "Fornecedor Exemplo Ltd.",
                "exemplo@fornecedor.com",
                gerar_hash_senha(SENHA_REFERENCIA),
            ),
            (
                "Fornecedor Europeu",
                "alemanha@fornecedor.com",
                gerar_hash_senha(SENHA_ALEMANHA),
            ),
            (
                "Fornecedor Nacional Ltda.",
                "brasil@fornecedor.com",
                gerar_hash_senha(SENHA_BRASIL),
            ),
        ]
        fornecedores_by_name: dict[str, Fornecedor] = {}
        for nome, email, senha_hash in fornecedores_data:
            fornecedor = db.query(Fornecedor).filter(Fornecedor.email == email).first()
            if not fornecedor:
                fornecedor = Fornecedor(nome=nome, email=email, senha_hash=senha_hash)
                db.add(fornecedor)
                db.flush()
            fornecedores_by_name[nome] = fornecedor

        compras_data = [
            (
                "João Pedro",
                "joao.pedro@compras.com",
                gerar_hash_senha(SENHA_COMPRAS),
            ),
        ]
        for nome, email, senha_hash in compras_data:
            membro = db.query(EquipeCompras).filter(EquipeCompras.email == email).first()
            if not membro:
                db.add(EquipeCompras(nome=nome, email=email, senha_hash=senha_hash))

        pedidos_data = [
            (
                "4500012589",
                "Fornecedor Exemplo Ltd.",
                "Argentina",
                "MARITIMO",
                date(2026, 11, 10),
            ),
            (
                "4500012590",
                "Fornecedor Europeu GmbH",
                "Alemanha",
                "AEREO",
                date(2026, 11, 12),
            ),
            (
                "4500012591",
                "Fornecedor Nacional Ltda.",
                "Brasil",
                "RODOVIARIO",
                date(2026, 11, 14),
            ),
        ]
        for numero, nome_fornecedor, pais, modal, data_pedido in pedidos_data:
            pedido = db.query(Pedido).filter(Pedido.numero_pedido == numero).first()
            if not pedido:
                fornecedor = fornecedores_by_name[nome_fornecedor]
                pedido = Pedido(
                    numero_pedido=numero,
                    fornecedor_id=fornecedor.id,
                    pais_origem=pais,
                    modal=modal,
                    data_pedido=data_pedido,
                )
                db.add(pedido)
                db.flush()

                obrigatorios = documentos_obrigatorios(modal, pais)
                for tipo_doc in TIPOS_DOCUMENTO:
                    db.add(
                        DocumentoPedido(
                            pedido_id=pedido.id,
                            tipo_documento=tipo_doc,
                            obrigatorio=tipo_doc in obrigatorios,
                            status="PENDENTE",
                        )
                    )

        db.commit()
    finally:
        db.close()
