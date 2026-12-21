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

const ROTULO_SITUACAO_STATUS: Record<string, string> = {
  PENDENTE: "Pendente",
  EM_ANALISE: "Em análise",
  APROVADO: "Aprovado",
  REJEITADO: "Rejeitado",
};

function formatarRotulo(codigo: string): string {
  return ROTULO_SITUACAO_STATUS[codigo] ?? codigo;
}

function estiloBadgeStatus(codigo: string): string {
  switch (codigo) {
    case "APROVADO":
      return "bg-emerald-50 text-emerald-700 border-emerald-200 ring-1 ring-emerald-600/15";
    case "EM_ANALISE":
      return "bg-sky-50 text-sky-700 border-sky-200 ring-1 ring-sky-600/15";
    case "REJEITADO":
      return "bg-rose-50 text-rose-700 border-rose-200 ring-1 ring-rose-600/15";
    case "PENDENTE":
    default:
      return "bg-amber-50 text-amber-800 border-amber-200 ring-1 ring-amber-600/15";
  }
}

function estiloStatusGeralDestaque(codigo: string): {
  banner: string;
  ponto: string;
  rotulo: string;
} {
  switch (codigo) {
    case "APROVADO":
      return {
        banner: "bg-emerald-50/90 border-emerald-200 text-emerald-900",
        ponto: "bg-emerald-600",
        rotulo: "text-emerald-700",
      };
    case "REJEITADO":
      return {
        banner: "bg-rose-50/90 border-rose-200 text-rose-900",
        ponto: "bg-rose-600",
        rotulo: "text-rose-700",
      };
    case "EM_ANALISE":
      return {
        banner: "bg-sky-50/90 border-sky-200 text-sky-900",
        ponto: "bg-sky-600",
        rotulo: "text-sky-700",
      };
    case "PENDENTE":
    default:
      return {
        banner: "bg-amber-50/90 border-amber-200 text-amber-950",
        ponto: "bg-amber-500",
        rotulo: "text-amber-800",
      };
  }
}

function estiloObrigatoriedade(obrigatorio: boolean): string {
  return obrigatorio
    ? "bg-indigo-50 text-sky-700 ring-sky-600/15"
    : "bg-slate-100 text-slate-600 ring-slate-500/15";
}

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
    if (!s) {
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
      setMensagem(`Documento marcado como ${formatarRotulo(decisao).toLowerCase()}.`);
      await carregarPedidos(sessao, detalhe.id);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao revisar");
    }
  }

  function sair() {
    limparSessao();
    router.push("/");
  }

  const destaqueGeral = detalhe
    ? estiloStatusGeralDestaque(detalhe.situacao_geral)
    : null;

  const obrigatoriosAprovados = detalhe
    ? detalhe.documentos.filter((d) => d.obrigatorio && d.status === "APROVADO").length
    : 0;
  const totalObrigatorios = detalhe
    ? detalhe.documentos.filter((d) => d.obrigatorio).length
    : 0;
  const emAnaliseCount = detalhe
    ? detalhe.documentos.filter((d) => d.status === "EM_ANALISE").length
    : 0;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-block rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-sky-700">
                Comércio Exterior
              </span>
              <span className="text-xs font-medium text-slate-500">
                Equipe de Compras
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Área da Equipe de Compras
            </h1>
            <p className="text-sm text-slate-600">
              {sessao?.nome}
              {sessao?.email ? ` · ${sessao.email}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={sair}
            className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          >
            Sair
          </button>
        </header>

        <Alerta tipo="erro" mensagem={erro} onFechar={() => setErro("")} />
        <Alerta tipo="sucesso" mensagem={mensagem} onFechar={() => setMensagem("")} />

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <h2 className="font-semibold text-slate-900">Pedidos para conferência</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {pedidos.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Número</th>
                  <th className="px-5 py-3">Fornecedor</th>
                  <th className="px-5 py-3">País</th>
                  <th className="px-5 py-3">Modal</th>
                  <th className="px-5 py-3">Situação geral</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pedidos.map((p) => {
                  const ativo = detalhe?.id === p.id;
                  return (
                    <tr
                      key={p.id}
                      onClick={() => {
                        if (!sessao) return;
                        carregarDetalhe(sessao, p.id).catch((e) =>
                          setErro(
                            e instanceof Error ? e.message : "Erro ao carregar pedido"
                          )
                        );
                      }}
                      className={`cursor-pointer transition ${
                        ativo
                          ? "bg-sky-50/70"
                          : "bg-white hover:bg-slate-50"
                      }`}
                    >
                      <td className="px-5 py-3.5 font-semibold text-slate-900">
                        {p.numero_pedido}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">{p.fornecedor}</td>
                      <td className="px-5 py-3.5 text-slate-600">{p.pais_origem}</td>
                      <td className="px-5 py-3.5 text-slate-600">{p.modal}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${estiloBadgeStatus(
                            p.situacao_geral
                          )}`}
                        >
                          {formatarRotulo(p.situacao_geral)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {detalhe && (
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  Documentos — Pedido {detalhe.numero_pedido}
                </h2>
                <p className="text-sm text-slate-600">
                  {detalhe.fornecedor} · {detalhe.pais_origem} · {detalhe.modal} ·{" "}
                  {new Date(`${detalhe.data_pedido}T00:00:00`).toLocaleDateString(
                    "pt-BR"
                  )}
                </p>
              </div>
            </div>

            {destaqueGeral && (
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 ${destaqueGeral.banner}`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${destaqueGeral.ponto}`}
                  />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
                      Situação geral do pedido
                    </p>
                    <p className={`text-base font-bold ${destaqueGeral.rotulo}`}>
                      {formatarRotulo(detalhe.situacao_geral)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs font-medium opacity-90">
                  <span>
                    Em análise:{" "}
                    <strong className="font-semibold">{emAnaliseCount}</strong>
                  </span>
                  <span>
                    Obrigatórios aprovados:{" "}
                    <strong className="font-semibold">
                      {obrigatoriosAprovados}/{totalObrigatorios}
                    </strong>
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {documentosOrdenados.map((doc) => {
                const versoesOrdenadas = [...doc.versoes].sort(
                  (a, b) => a.numero_versao - b.numero_versao
                );
                const ultimaVersao = versoesOrdenadas[versoesOrdenadas.length - 1];
                const motivoAtual = ultimaVersao ? motivos[ultimaVersao.id] || "" : "";
                const podeRevisar =
                  Boolean(ultimaVersao) && doc.status === "EM_ANALISE";

                return (
                  <div
                    key={doc.id}
                    className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/40 p-4 transition hover:border-slate-300"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">
                          {doc.tipo_documento}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ${estiloObrigatoriedade(
                            doc.obrigatorio
                          )}`}
                        >
                          {doc.obrigatorio ? "Obrigatório" : "Opcional"}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${estiloBadgeStatus(
                          doc.status
                        )}`}
                      >
                        {formatarRotulo(doc.status)}
                      </span>
                    </div>

                    {ultimaVersao ? (
                      <div className="space-y-3 text-sm">
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            disabled={versaoAbrindoId === ultimaVersao.id}
                            onClick={() => handleVisualizarPdf(ultimaVersao.id)}
                            className="cursor-pointer text-xs font-medium text-sky-700 underline-offset-2 hover:text-sky-800 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {versaoAbrindoId === ultimaVersao.id
                              ? "Abrindo..."
                              : "Visualizar PDF"}
                          </button>

                          {doc.versoes.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setDocHistorico(doc)}
                              className="cursor-pointer text-xs font-medium text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline"
                            >
                              Histórico ({doc.versoes.length})
                            </button>
                          )}
                        </div>

                        {podeRevisar && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                revisar(doc.tipo_documento, ultimaVersao.id, "APROVADO")
                              }
                              className="cursor-pointer rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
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
                              className="min-w-52 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                revisar(doc.tipo_documento, ultimaVersao.id, "REJEITADO")
                              }
                              className="cursor-pointer rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-600/20"
                            >
                              Rejeitar
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">
                        Nenhum documento enviado.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {docHistorico && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
            onClick={() => setDocHistorico(null)}
          >
            <div
              className="max-h-[85vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Histórico — {docHistorico.tipo_documento}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Pedido {detalhe?.numero_pedido} ·{" "}
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 font-semibold ${estiloBadgeStatus(
                        docHistorico.status
                      )}`}
                    >
                      {formatarRotulo(docHistorico.status)}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDocHistorico(null)}
                  className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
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
      </div>
    </main>
  );
}
