from datetime import datetime, date
from sqlalchemy import Boolean, Column, Date, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from app.db.session import Base


class Fornecedor(Base):
    __tablename__ = "fornecedor"
    id = Column(Integer, primary_key=True)
    nome = Column(String(120), unique=True, nullable=False)
    email = Column(String(160), unique=True, nullable=False)
    senha_hash = Column(String(255), nullable=False)

    pedidos = relationship("Pedido", back_populates="fornecedor")


class EquipeCompras(Base):
    __tablename__ = "equipe_compras"
    id = Column(Integer, primary_key=True)
    nome = Column(String(120), nullable=False)
    email = Column(String(160), unique=True, nullable=False)
    senha_hash = Column(String(255), nullable=False)


class Pedido(Base):
    __tablename__ = "pedido"
    id = Column(Integer, primary_key=True)
    numero_pedido = Column(String(30), unique=True, nullable=False)
    fornecedor_id = Column(Integer, ForeignKey("fornecedor.id"), nullable=False)
    pais_origem = Column(String(80), nullable=False)
    modal = Column(String(20), nullable=False)  # MARITIMO | AEREO | RODOVIARIO
    data_pedido = Column(Date, nullable=False)

    fornecedor = relationship("Fornecedor")
    documentos = relationship(
        "DocumentoPedido",
        back_populates="pedido",
        cascade="all, delete-orphan",
    )


class DocumentoPedido(Base):
    __tablename__ = "documento_pedido"
    __table_args__ = (UniqueConstraint("pedido_id", "tipo_documento"),)

    id = Column(Integer, primary_key=True)
    pedido_id = Column(Integer, ForeignKey("pedido.id"), nullable=False)
    tipo_documento = Column(String(30), nullable=False)  # INVOICE | PACKING_LIST | BL | AWB | CO | OUTRO
    obrigatorio = Column(Boolean, nullable=False, default=False)
    status = Column(String(20), nullable=False, default="PENDENTE")  # PENDENTE | EM_ANALISE | APROVADO | REJEITADO

    pedido = relationship("Pedido", back_populates="documentos")
    versoes = relationship(
        "VersaoDocumento",
        back_populates="documento",
        order_by="VersaoDocumento.numero_versao.desc()",
        cascade="all, delete-orphan",
    )


class VersaoDocumento(Base):
    __tablename__ = "versao_documento"
    __table_args__ = (UniqueConstraint("documento_id", "numero_versao"),)

    id = Column(Integer, primary_key=True)
    documento_id = Column(Integer, ForeignKey("documento_pedido.id"), nullable=False)
    numero_versao = Column(Integer, nullable=False)
    nome_arquivo = Column(String(255), nullable=False)
    caminho_arquivo = Column(String(500), nullable=False)
    enviado_por_id = Column(Integer, ForeignKey("equipe_compras.id"), nullable=True)
    enviado_em = Column(DateTime, default=datetime.utcnow, nullable=False)

    documento = relationship("DocumentoPedido", back_populates="versoes")
    enviado_por = relationship("EquipeCompras")
    revisoes = relationship(
        "RevisaoDocumento",
        back_populates="versao",
        order_by="RevisaoDocumento.revisado_em.desc()",
        cascade="all, delete-orphan",
    )


class RevisaoDocumento(Base):
    __tablename__ = "revisao_documento"
    id = Column(Integer, primary_key=True)
    versao_id = Column(Integer, ForeignKey("versao_documento.id"), nullable=False)
    revisor_id = Column(Integer, ForeignKey("equipe_compras.id"), nullable=True)
    decisao = Column(String(20), nullable=False)  # APROVADO | REJEITADO
    motivo = Column(Text, nullable=True)
    revisado_em = Column(DateTime, default=datetime.utcnow, nullable=False)

    versao = relationship("VersaoDocumento", back_populates="revisoes")
    revisor = relationship("EquipeCompras")
