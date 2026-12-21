# Portal de Documentos de Importação

Aplicação web full-stack para gestão, envio e conferência documental em processos de importação, separando os fluxos de **Fornecedor** e **Equipe de Compras** com versionamento de PDFs, revisão e status da situação geral do pedido.

## Como executar o projeto

### Pré-requisitos
- Docker e Docker Compose

### Clonar e subir a aplicação

```bash
git clone https://github.com/ezequielhenrique/sistema-fornecedores.git
cd sistema-fornecedores
docker compose up --build
```

### Acessos locais

* Frontend (Next.js): `http://localhost:3000`
* Backend (FastAPI): `http://localhost:8000`
* Documentação (Swagger): `http://localhost:8000/docs`

## Como executar os testes

```bash
docker compose exec backend python -m pytest -v

```

## Regras de negócio

### Documentos obrigatórios

| Documento | Quando é obrigatório |
| --- | --- |
| `INVOICE` (Fatura Comercial) | Sempre |
| `PACKING_LIST` (Lista de Volumes) | Sempre |
| `BL` (Bill of Lading) | Modal `MARITIMO` |
| `AWB` (Air Waybill) | Modal `AEREO` |
| `CO` (Certificado de Origem) | País de origem na América do Sul |
| `OTHER` | Opcional / apoio |

### Situação geral do pedido

A situação geral considera **apenas os documentos obrigatórios** (documentos opcionais não bloqueiam o fechamento do pedido):

* **Aprovado:** todos os documentos obrigatórios estão aprovados.
* **Demais casos:** quando houver pendência, análise ou rejeição entre os obrigatórios, o pedido não é marcado como aprovado.

## Requisitos funcionais implementados

1. **Listagem de pedidos:** exibe número do pedido, fornecedor, país de origem, modal e situação geral.
2. **Detalhe do pedido:** lista cada tipo de documento, indicação de obrigatoriedade, estado atual e ações permitidas conforme o perfil.
3. **Envio de PDF:** fornecedor envia o arquivo para um tipo de documento e o status transita para `EM_ANALISE`.
4. **Conferência e decisão:** aprovador visualiza o PDF e registra aprovação ou rejeição com motivo obrigatório.
5. **Reenvio após rejeição:** fornecedor visualiza o motivo registrado e envia uma nova versão em PDF.
6. **Histórico de versões e decisões:** exibe versões anteriores do documento e as respectivas decisões tomadas sobre elas.

## Diferenciais implementados

* Testes automatizados das regras de negócio (`pytest`).
* Documentação da API com Swagger/OpenAPI.
* Histórico completo de versões e decisões em linha do tempo.

## Dados iniciais

### Fornecedores

| Nome | E-mail | Modal | País |
| --- | --- | --- | --- |
| Fornecedor Exemplo Ltd. | `exemplo@fornecedor.com` | `MARITIMO` | Argentina |
| Fornecedor Europeu | `alemanha@fornecedor.com` | `AEREO` | Alemanha |
| Fornecedor Nacional Ltda. | `brasil@fornecedor.com` | `RODOVIARIO` | Brasil |

### Equipe de compras

| Nome | E-mail |
| --- | --- |
| João Pedro | `joao.pedro@compras.com` |

## Credenciais de acesso (para teste)

| Perfil | E-mail | Senha |
| --- | --- | --- |
| Fornecedor | exemplo@fornecedor.com |Fornecedor@2026 |
| Fornecedor | alemanha@fornecedor.com |EuropaAereo#2026 |
| Fornecedor | brasil@fornecedor.com |BrasilTerra$2026 |
| Compras | joao.pedro@compras.com |ComprasJP#2026 |


## Provocações técnicas

1. **Como você modelou os documentos, as versões e as decisões para não perder o histórico?**

Cada envio cria um novo registro de versão vinculado ao documento por identificador, numerado a partir das versões já existentes, enquanto as decisões ficam em registros próprios sem sobrescrever o histórico.

2. **Onde e como você guardou os PDFs? O que mudaria para um ambiente de produção?**

Foram armazenados no disco local, com acesso mediado pelo backend e apenas metadados e referência salvos no banco. Em produção, o ideal seria migrar para um serviço de Object Storage, mantendo no banco só os metadados e a chave de referência do arquivo.

3. **Como o back-end sabe quem é o usuário e impede que um fornecedor veja os pedidos de outro?**

O backend identifica o usuário pela sessão enviada e aplica filtros de escopo no servidor. Para fornecedores, restringe aos pedidos do próprio fornecedor, para equipe de compras, libera todos os pedidos. O front apenas mantém o estado da sessão para a simulação. Em produção, isso exigiria autenticação real através de tokens JWT e checagem de permissão em cada rota.

4. **Como garantir que o arquivo enviado é mesmo um PDF, e qual tamanho máximo você aceitaria?**

O envio passa por duas checagens antes de ser aceito, inicialmente confirma se o conteúdo tem a assinatura inicial de um PDF para bloquear arquivos inválidos e limita o tamanho em até 10 MB, que cobre a grande maioria dos documentos sem pesar na memória.

5. **Que testes você escreveria primeiro e por quê?**

Os testes pra validar as regras de negócio, principalmente as que envolvem a obrigatoriedade dos campos de acordo com o modal e o país selecionado. Assim, é possível garantir que o sistema está validando corretamente cada combinação e que os campos obrigatórios realmente são exigidos quando necessário.

6. **Como você avisaria o fornecedor de uma rejeição (e-mail, Teams, outro)? Que ferramenta usaria?**

Utilizaria o e-mail como canal oficial para avisar o fornecedor sobre a rejeição, informando o motivo, os detalhes do pedido e um link direto para o portal. Para o envio, poderia ser utilizado um SMTP autenticado com TLS/SSL, garantindo que a comunicação seja feita de forma segura.
