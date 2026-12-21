"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  apiFetch,
  baixarVersao,
  lerSessao,
  limparSessao,
  revisarDocumentoApi,
} from "@/lib/api";
import {
  DocumentoItem,
  PedidoDetalhe,
  PedidoResumo,
  SessaoUsuario,
} from "@/types/pedidos";
import { HistoricoDocumento } from "@/components/HistoricoDocumento";
import { Alerta } from "@/components/Alerta";

const PRIORIDADE_STATUS: Record<string, number> = {
  EM_ANALISE: 0,
  REJEITADO: 1,
  PENDENTE: 2,
  APROVADO: 3,
};

function ordenarDocumentos(docs: DocumentoItem[]): DocumentoItem[] {
  return [...docs].sort((a, b) => {
    const pa = PRIORIDADE_STATUS[a.status] ?? 99;
    const pb = PRIORIDADE_STATUS[b.status] ?? 99;
    if (pa !== pb) return pa - pb;
    if (a.obrigatorio !== b.obrigatorio) return a.obrigatorio ? -1 : 1;
    return a.tipo_documento.localeCompare(b.tipo_documento, "pt-BR");
  });
}

export default function ComprasPage() {
  const router = useRouter();
  const [sessao, setSessao] = useState<SessaoUsuario | null>(null);
  const [pedidos, setPedidos] = useState<PedidoResumo[]>([]);
  const [detalhe, setDetalhe] = useState<PedidoDetalhe | null>(null);
  const [versaoAbrindoId, setVersaoAbrindoId] = useState<number | null>(null);
  const [docHistorico, setDocHistorico] = useState<DocumentoItem | null>(null);
  const [motivos, setMotivos] = useState<Record<number, string>>({});
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  const documentosOrdenados = useMemo(
    () => (detalhe ? ordenarDocumentos(detalhe.documentos) : []),
    [detalhe]
  );

  async function carregarDetalhe(s: SessaoUsuario, pedidoId: number) {
    const d = await apiFetch<PedidoDetalhe>(`/api/pedidos/${pedidoId}`, s);
    setDetalhe(d);
  }

  async function carregarPedidos(s: SessaoUsuario, selecionarId?: number) {
    const lista = await apiFetch<PedidoResumo[]>("/api/pedidos", s);
    setPedidos(lista);
    const alvoId = selecionarId ?? detalhe?.id ?? lista[0]?.id;
    if (alvoId) {
      await carregarDetalhe(s, alvoId);
    } else {
      setDetalhe(null);
    }
  }

  useEffect(() => {
    const s = lerSessao();
    if (!s || s.perfil !== "EQUIPE_COMPRAS") {
      router.replace("/");
      return;
    }
    setSessao(s);
    carregarPedidos(s).catch((e) =>
      setErro(e instanceof Error ? e.message : "Erro ao carregar")
    );
  }, [router]);

  async function handleVisualizarPdf(versaoId: number) {
    if (!sessao) return;
    setErro("");
    setVersaoAbrindoId(versaoId);
    try {
      const blob = await baixarVersao(sessao, versaoId);
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao carregar PDF");
    } finally {
      setVersaoAbrindoId(null);
    }
  }

  async function revisar(
    tipoDocumento: string,
    versaoId: number,
    decisao: "APROVADO" | "REJEITADO"
  ) {
    if (!sessao || !detalhe) return;
    const motivo = (motivos[versaoId] || "").trim();
    if (decisao === "REJEITADO" && !motivo) {
      setErro("Informe o motivo para rejeitar o documento.");
      return;
    }
    setErro("");
    setMensagem("");
    try {
      await revisarDocumentoApi(sessao, detalhe.id, tipoDocumento, {
        decisao,
        comentario: decisao === "REJEITADO" ? motivo : null,
      });
      setMensagem(`Documento marcado como ${decisao}.`);
      await carregarPedidos(sessao, detalhe.id);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao revisar");
    }
  }

  function sair() {
    limparSessao();
    router.push("/");
  }

  return (
    <main className="max-w-6xl mx-auto p-6 space-y-6">
      <header className="flex items-center justify-between border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold">Área da Equipe de Compras</h1>
          <p className="text-sm text-gray-600">
            {sessao?.nome} ({sessao?.email})
          </p>
        </div>
        <button onClick={sair} className="border rounded px-3 py-1.5 text-sm">
          Sair
        </button>
      </header>

      <Alerta tipo="erro" mensagem={erro} onFechar={() => setErro("")} />
      <Alerta tipo="sucesso" mensagem={mensagem} onFechar={() => setMensagem("")}/>

      <section className="border rounded overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="p-3">Número</th>
              <th className="p-3">Fornecedor</th>
              <th className="p-3">País</th>
              <th className="p-3">Modal</th>
              <th className="p-3">Situação geral</th>
            </tr>
          </thead>
          <tbody>
            {pedidos.map((p) => (
              <tr
                key={p.id}
                onClick={() => {
                  if (!sessao) return;
                  carregarDetalhe(sessao, p.id).catch((e) =>
                    setErro(e instanceof Error ? e.message : "Erro ao carregar pedido")
                  );
                }}
                className={`border-b cursor-pointer hover:bg-gray-50 ${
                  detalhe?.id === p.id ? "bg-gray-100" : ""
                }`}
              >
                <td className="p-3 font-medium">{p.numero_pedido}</td>
                <td className="p-3">{p.fornecedor}</td>
                <td className="p-3">{p.pais_origem}</td>
                <td className="p-3">{p.modal}</td>
                <td className="p-3">{p.situacao_geral}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {detalhe && (
        <section className="space-y-3">
          <h2 className="font-semibold text-lg">
            Documentos — Pedido {detalhe.numero_pedido} ({detalhe.situacao_geral})
          </h2>

          {documentosOrdenados.map((doc) => {
            const versoesOrdenadas = [...doc.versoes].sort(
              (a, b) => a.numero_versao - b.numero_versao
            );
            const ultimaVersao = versoesOrdenadas[versoesOrdenadas.length - 1];
            const motivoAtual = ultimaVersao ? motivos[ultimaVersao.id] || "" : "";
            const podeRevisar = Boolean(ultimaVersao) && doc.status === "EM_ANALISE";

            return (
              <div key={doc.id} className="border rounded p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-medium">{doc.tipo_documento}</span>{" "}
                    <span className="text-xs text-gray-500">
                      ({doc.obrigatorio ? "Obrigatório" : "Opcional"})
                    </span>
                  </div>
                  <span className="text-xs font-semibold">{doc.status}</span>
                </div>

                {ultimaVersao ? (
                  <div className="space-y-3 text-sm">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={versaoAbrindoId === ultimaVersao.id}
                        onClick={() => handleVisualizarPdf(ultimaVersao.id)}
                        className="underline text-xs disabled:opacity-50"
                      >
                        {versaoAbrindoId === ultimaVersao.id
                          ? "Abrindo..."
                          : "Visualizar PDF"}
                      </button>

                      {doc.versoes.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setDocHistorico(doc)}
                          className="underline text-xs text-gray-700 hover:text-black"
                        >
                          Histórico ({doc.versoes.length})
                        </button>
                      )}
                    </div>

                    {podeRevisar && (
                      <div className="flex flex-wrap gap-2 items-center">
                        <button
                          type="button"
                          onClick={() =>
                            revisar(doc.tipo_documento, ultimaVersao.id, "APROVADO")
                          }
                          className="bg-black text-white text-xs px-3 py-1.5 rounded"
                        >
                          Aprovar
                        </button>
                        <input
                          type="text"
                          placeholder="Motivo da rejeição (obrigatório)"
                          value={motivoAtual}
                          onChange={(e) =>
                            setMotivos((prev) => ({
                              ...prev,
                              [ultimaVersao.id]: e.target.value,
                            }))
                          }
                          className="border rounded px-2.5 py-1.5 text-xs flex-1 min-w-52"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            revisar(doc.tipo_documento, ultimaVersao.id, "REJEITADO")
                          }
                          className="border border-red-600 text-red-600 text-xs px-3 py-1.5 rounded"
                        >
                          Rejeitar
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500">Nenhum documento enviado.</p>
                )}
              </div>
            );
          })}
        </section>
      )}

      {docHistorico && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setDocHistorico(null)}
        >
          <div
            className="w-full max-w-xl rounded border bg-white p-5 space-y-4 shadow-lg max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-semibold text-base">
                  Histórico — {docHistorico.tipo_documento}
                </h3>
                <p className="text-xs text-gray-500">
                  Pedido {detalhe?.numero_pedido} · {docHistorico.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDocHistorico(null)}
                className="border rounded px-2.5 py-1 text-xs hover:bg-gray-50"
              >
                Fechar
              </button>
            </div>

            <HistoricoDocumento
              key={docHistorico.id}
              doc={docHistorico}
              versaoAtivaId={versaoAbrindoId}
              onVisualizarPdf={handleVisualizarPdf}
            />
          </div>
        </div>
      )}
    </main>
  );
}
