from datetime import date
from sqlalchemy.orm import Session
from app.core.security import gerar_hash_senha
from app.db.models import DocumentoPedido, EquipeCompras, Fornecedor, Pedido
from app.db.session import SessionLocal
from app.services.rules import TIPOS_DOCUMENTO, documentos_obrigatorios

SENHA_PADRAO = "senha123"


def seed_db():
    db: Session = SessionLocal()
    try:
        hash_padrao = gerar_hash_senha(SENHA_PADRAO)

        fornecedores_data = [
            ("Fornecedor Exemplo Ltd.", "exemplo@fornecedor.com", hash_padrao),
            ("Fornecedor Europeu S.A.", "outro@fornecedor.com", hash_padrao),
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
            ("Aprovador Moura", "aprovador@moura.com", hash_padrao),
        ]
        for nome, email, senha_hash in compras_data:
            membro = db.query(EquipeCompras).filter(EquipeCompras.email == email).first()
            if not membro:
                db.add(EquipeCompras(nome=nome, email=email, senha_hash=senha_hash))

        pedidos_data = [
            ("4500012589", "Fornecedor Exemplo Ltd.", "Argentina", "MARITIMO", date(2026, 11, 10)),
            ("4500012590", "Fornecedor Europeu S.A.", "Alemanha", "AEREO", date(2026, 11, 12)),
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
