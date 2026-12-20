import unicodedata


def normalizar_pais(pais):
    sem_acentos = unicodedata.normalize("NFKD", pais)
    sem_acentos = "".join(ch for ch in sem_acentos if not unicodedata.combining(ch))

    return "_".join(sem_acentos.strip().upper().split())


AMERICA_DO_SUL = [
    "ARGENTINA", 
    "BOLIVIA", 
    "BRASIL", 
    "CHILE", 
    "COLOMBIA", 
    "EQUADOR",
    "GUIANA", 
    "PARAGUAI", 
    "PERU", 
    "SURINAME", 
    "URUGUAI", 
    "VENEZUELA"
]

TIPOS_DOCUMENTO = ["INVOICE", "PACKING_LIST", "BL", "AWB", "CO", "OTHER"]

MODAIS = ["MARITIMO", "AEREO", "RODOVIARIO"]


def documentos_obrigatorios(modal: str, pais_origem: str):
    req = ["INVOICE", "PACKING_LIST"]

    if modal == "MARITIMO":
        req.append("BL")
    if modal == "AEREO":
        req.append("AWB")
    if normalizar_pais(pais_origem) in AMERICA_DO_SUL:
        req.append("CO")

    return req
