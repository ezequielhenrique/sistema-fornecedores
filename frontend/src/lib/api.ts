import { Perfil, SessaoUsuario, PedidoDetalhe, PedidoResumo, UploadVersaoResposta, RevisaoDocumentoPayload } from "@/types/pedidos";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const COOKIE_PERFIL = "sessao_perfil";

export function salvarSessao(sessao: SessaoUsuario) {
  localStorage.setItem("sessao_usuario", JSON.stringify(sessao));
  if (typeof document !== "undefined") {
    document.cookie = `${COOKIE_PERFIL}=${encodeURIComponent(sessao.perfil)}; Path=/; SameSite=Lax`;
  }
}

export function lerSessao(): SessaoUsuario | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("sessao_usuario");
  return raw ? (JSON.parse(raw) as SessaoUsuario) : null;
}

export function limparSessao() {
  localStorage.removeItem("sessao_usuario");
  if (typeof document !== "undefined") {
    document.cookie = `${COOKIE_PERFIL}=; Path=/; Max-Age=0; SameSite=Lax`;
  }
}

export async function loginApi(rota: "fornecedor" | "compras", email: string, senha: string) {
  const res = await fetch(`${API_URL}/api/auth/login/${rota}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, senha }),
  });
  if (!res.ok) throw new Error("Credenciais inválidas");
  return (await res.json()) as SessaoUsuario;
}

export async function apiFetch<T>(path: string, sessao: SessaoUsuario, init?: RequestInit): Promise<T> {
  const perfilHeader: Perfil = sessao.perfil;
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "X-Perfil": perfilHeader,
      "X-Usuario-Id": String(sessao.id),
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Erro na requisição");
  }
  return res.json() as Promise<T>;
}

export function listarPedidos(sessao: SessaoUsuario): Promise<PedidoResumo[]> {
  return apiFetch<PedidoResumo[]>("/api/pedidos", sessao);
}

export function detalharPedido(sessao: SessaoUsuario, pedidoId: number): Promise<PedidoDetalhe> {
  return apiFetch<PedidoDetalhe>(`/api/pedidos/${pedidoId}`, sessao);
}

export function uploadDocumento(
  sessao: SessaoUsuario,
  pedidoId: number,
  tipoDocumento: string,
  file: File
): Promise<UploadVersaoResposta> {
  const formData = new FormData();
  formData.append("file", file);

  return apiFetch<UploadVersaoResposta>(
    `/api/pedidos/${pedidoId}/documentos/${encodeURIComponent(tipoDocumento)}/upload`,
    sessao,
    { method: "POST", body: formData }
  );
}

export async function baixarVersao(
  sessao: SessaoUsuario,
  versaoId: number
): Promise<Blob> {
  const perfilHeader: Perfil = sessao.perfil;
  const res = await fetch(`${API_URL}/api/versoes/${versaoId}/arquivo`, {
    headers: {
      "X-Perfil": perfilHeader,
      "X-Usuario-Id": String(sessao.id),
    },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Falha ao baixar o PDF");
  }

  return res.blob();
}

export async function revisarDocumentoApi(
  sessao: SessaoUsuario,
  pedidoId: number,
  tipoDocumento: string,
  payload: RevisaoDocumentoPayload
) {
  return apiFetch(
    `/api/pedidos/${pedidoId}/documentos/${encodeURIComponent(tipoDocumento)}/revisar`,
    sessao,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
}

export async function baixarVersaoApi(
  sessao: SessaoUsuario,
  versaoId: number
): Promise<Blob> {
  const baseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(
    /\/$/,
    ""
  );
  const response = await fetch(`${baseUrl}/api/versoes/${versaoId}/arquivo`, {
    headers: {
      "X-Perfil": sessao.perfil,
      "X-Usuario-Id": String(sessao.id),
    },
  });

  if (!response.ok) {
    const texto = await response.text();
    throw new Error(texto || "Falha ao carregar o PDF");
  }

  return response.blob();
}