export type Perfil = "FORNECEDOR" | "EQUIPE_COMPRAS";

export interface SessaoUsuario {
  perfil: Perfil;
  id: number;
  nome: string;
  email: string;
}

export interface RevisaoItem {
  id: number;
  decisao: "APROVADO" | "REJEITADO";
  motivo: string | null;
  revisado_em: string;
}

export interface VersaoItem {
  id: number;
  numero_versao: number;
  nome_arquivo: string;
  enviado_em: string;
  revisoes: RevisaoItem[];
}

export interface DocumentoItem {
  id: number;
  tipo_documento: string;
  obrigatorio: boolean;
  status: "PENDENTE" | "EM_ANALISE" | "APROVADO" | "REJEITADO";
  versoes: VersaoItem[];
}

export interface PedidoResumo {
  id: number;
  numero_pedido: string;
  fornecedor: string;
  pais_origem: string;
  modal: string;
  data_pedido: string;
  situacao_geral: string;
}

export interface PedidoDetalhe extends PedidoResumo {
  documentos: DocumentoItem[];
}

export interface UploadVersaoResposta {
  versao_id: number;
  numero_versao: number;
  status: string;
}

export interface RevisaoDocumentoPayload {
  decisao: "APROVADO" | "REJEITADO";
  comentario?: string | null;
}