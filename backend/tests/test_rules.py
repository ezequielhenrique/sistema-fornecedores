import pytest

from app.services.rules import documentos_obrigatorios


@pytest.mark.parametrize(
    ("modal", "pais", "esperados"),
    [
        ("MARITIMO", "Argentina", {"INVOICE", "PACKING_LIST", "BL", "CO"}),
        ("AEREO", "Alemanha", {"INVOICE", "PACKING_LIST", "AWB"}),
        ("RODOVIARIO", "Bolívia", {"INVOICE", "PACKING_LIST", "CO"}),
        ("AEREO", "Estados Unidos", {"INVOICE", "PACKING_LIST", "AWB"}),
        ("MARITIMO", "Costa do Marfim", {"INVOICE", "PACKING_LIST", "BL"}),
        ("AEREO", "   colômbia", {"INVOICE", "PACKING_LIST", "AWB", "CO"}),
        ("MARITIMO", "PERÚ", {"INVOICE", "PACKING_LIST", "BL", "CO"}),
        ("RODOVIARIO", "BrAsIl", {"INVOICE", "PACKING_LIST", "CO"}),
        ("RODOVIARIO", "Alemanha", {"INVOICE", "PACKING_LIST"}),
        ("RODOVIARIO", "Chile", {"INVOICE", "PACKING_LIST", "CO"}),
    ],
)
def test_documentos_obrigatorios_cenarios_variados(modal, pais, esperados):
    obrigatorios = documentos_obrigatorios(modal, pais)
    assert set(obrigatorios) == esperados
    assert len(obrigatorios) == len(set(obrigatorios))


@pytest.mark.parametrize("pais_invalido", ["", "   "])
def test_documentos_obrigatorios_pais_vazio(pais_invalido):
    with pytest.raises(ValueError, match="País de origem"):
        documentos_obrigatorios("MARITIMO", pais_invalido)


def test_documentos_obrigatorios_modal_invalido():
    with pytest.raises(ValueError, match="Modal inválido"):
        documentos_obrigatorios("FERROVIARIO", "Argentina")
