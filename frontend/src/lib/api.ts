import { Perfil, SessaoUsuario, PedidoDetalhe, PedidoResumo, UploadVersaoResposta } from "@/types/pedidos";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export function salvarSessao(sessao: SessaoUsuario) {
  localStorage.setItem("sessao_usuario", JSON.stringify(sessao));
}

export function lerSessao(): SessaoUsuario | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("sessao_usuario");
  return raw ? (JSON.parse(raw) as SessaoUsuario) : null;
}

export function limparSessao() {
  localStorage.removeItem("sessao_usuario");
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
