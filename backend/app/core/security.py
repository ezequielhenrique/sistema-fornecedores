from pwdlib import PasswordHash

password_hash = PasswordHash.recommended()


def gerar_hash_senha(senha):
    return password_hash.hash(senha)


def verificar_senha(senha_digitada, hash_armazenado):
    return password_hash.verify(senha_digitada, hash_armazenado)
