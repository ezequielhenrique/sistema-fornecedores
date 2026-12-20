from datetime import date
from sqlalchemy.orm import Session
from app.db.session import Base, engine, SessionLocal
from app.db.models import Fornecedor, EquipeCompras, Pedido, DocumentoPedido
from app.services.rules import DOC_TYPES, required_doc_types
from app.core.security import gerar_hash_senha


SENHA_PADRAO = 'senha123'
HASH_SENHA_PADRAO = gerar_hash_senha(SENHA_PADRAO)


def seed_db():
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()
    try:
        fornecedores_data = [
            ("Fornecedor Exemplo Ltd.", "exemplo@fornecedor.com", HASH_SENHA_PADRAO),
            ("Fornecedor Europeu S.A.", "outro@fornecedor.com", HASH_SENHA_PADRAO),
        ]
        fornecedores_by_name: dict[str, Fornecedor] = {}
        for nome, email, senha in fornecedores_data:
            fornecedor = db.query(Fornecedor).filter(Fornecedor.email == email).first()
            if not fornecedor:
                fornecedor = Fornecedor(nome=nome, email=email, senha=senha)
                db.add(fornecedor)
                db.flush()
            fornecedores_by_name[nome] = fornecedor

        compras_data = [
            ("Aprovador Moura", "aprovador@moura.com", HASH_SENHA_PADRAO),
        ]
        for nome, email, senha in compras_data:
            membro = db.query(EquipeCompras).filter(EquipeCompras.email == email).first()
            if not membro:
                db.add(EquipeCompras(nome=nome, email=email, senha=senha))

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

                obrigatorios = required_doc_types(modal, pais)
                for tipo_doc in DOC_TYPES:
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
