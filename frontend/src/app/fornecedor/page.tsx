"use client";

import { ChangeEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  lerSessao,
  limparSessao,
  listarPedidos,
  detalharPedido,
  uploadDocumento,
  baixarVersao,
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

const ORDEM_DOCUMENTOS = [
  "INVOICE",
  "PACKING_LIST",
  "BL",
  "AWB",
  "CO",
  "OTHER",
];

function prioridadeDocumento(doc: DocumentoItem): number {
  if (doc.status === "REJEITADO") return 0;
  if (doc.status === "PENDENTE" && doc.obrigatorio) return 1;
  if (doc.status === "EM_ANALISE") return 2;
  if (doc.status === "PENDENTE") return 3;
  if (doc.status === "APROVADO") return 4;
  return 5;
}

export default function FornecedorPage() {
  const router = useRouter();
  const [sessao, setSessao] = useState<SessaoUsuario | null>(null);
  const [pedidos, setPedidos] = useState<PedidoResumo[]>([]);
  const [detalhe, setDetalhe] = useState<PedidoDetalhe | null>(null);
  const [carregandoPedidos, setCarregandoPedidos] = useState(false);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [enviandoTipo, setEnviandoTipo] = useState<string | null>(null);
  const [visualizandoVersaoId, setVisualizandoVersaoId] = useState<number | null>(null);
  const [docHistorico, setDocHistorico] = useState<DocumentoItem | null>(null);

  const carregarDetalhe = useCallback(async (s: SessaoUsuario, pedidoId: number) => {
    setCarregandoDetalhe(true);
    try {
      const d = await detalharPedido(s, pedidoId);
      setDetalhe(d);
    } finally {
      setCarregandoDetalhe(false);
    }
  }, []);

  const carregarPedidos = useCallback(
    async (s: SessaoUsuario, selecionarId?: number) => {
      setCarregandoPedidos(true);
      try {
        const lista = await listarPedidos(s);
        setPedidos(lista);
        const alvoId = selecionarId ?? lista[0]?.id;
        if (alvoId) {
          await carregarDetalhe(s, alvoId);
        } else {
          setDetalhe(null);
        }
      } finally {
        setCarregandoPedidos(false);
      }
    },
    [carregarDetalhe]
  );

  const documentosOrdenados = [...(detalhe?.documentos ?? [])].sort((a, b) => {
    const diffPrioridade = prioridadeDocumento(a) - prioridadeDocumento(b);
    if (diffPrioridade !== 0) return diffPrioridade;

    const ia = ORDEM_DOCUMENTOS.indexOf(a.tipo_documento);
    const ib = ORDEM_DOCUMENTOS.indexOf(b.tipo_documento);
    const posA = ia === -1 ? ORDEM_DOCUMENTOS.length : ia;
    const posB = ib === -1 ? ORDEM_DOCUMENTOS.length : ib;
    return posA - posB;
  });

  useEffect(() => {
    const s = lerSessao();
    if (!s) {
      return;
    }
    setSessao(s);
    carregarPedidos(s).catch((e) =>
      setErro(e instanceof Error ? e.message : "Erro ao carregar pedidos")
    );
  }, [router, carregarPedidos]);

  async function handleUpload(
    tipoDocumento: string,
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!sessao || !detalhe || !file) return;

    setErro("");
    setMensagem("");
    setEnviandoTipo(tipoDocumento);

    try {
      const resposta = await uploadDocumento(sessao, detalhe.id, tipoDocumento, file);

      setMensagem(
        `Versão v${resposta.numero_versao} enviada para ${tipoDocumento}. Situação: ${
          formatarRotulo(resposta.status) ?? resposta.status
        }.`
      );
      await carregarPedidos(sessao, detalhe.id);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha no envio do PDF");
    } finally {
      setEnviandoTipo(null);
    }
  }

  async function handleVisualizarPdf(versaoId: number) {
    if (!sessao) return;
    setErro("");
    setVisualizandoVersaoId(versaoId);

    try {
      const blob = await baixarVersao(sessao, versaoId);
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao abrir PDF");
    } finally {
      setVisualizandoVersaoId(null);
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

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-block rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-sky-700">
                Comércio Exterior
              </span>
              <span className="text-xs font-medium text-slate-500">Fornecedor</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Área do Fornecedor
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

        <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h2 className="font-semibold text-slate-900">Meus pedidos</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                {pedidos.length}
              </span>
            </div>

            {carregandoPedidos && pedidos.length === 0 ? (
              <p className="text-sm text-slate-500">Carregando pedidos...</p>
            ) : pedidos.length === 0 ? (
              <p className="text-sm text-slate-500">Nenhum pedido encontrado.</p>
            ) : (
              <div className="space-y-2">
                {pedidos.map((p) => {
                  const ativo = detalhe?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setErro("");
                        if (sessao) {
                          carregarDetalhe(sessao, p.id).catch((e) =>
                            setErro(
                              e instanceof Error ? e.message : "Erro ao carregar detalhe"
                            )
                          );
                        }
                      }}
                      className={`w-full cursor-pointer rounded-lg border p-3 text-left text-sm transition ${
                        ativo
                          ? "border-sky-600 bg-sky-50/50 ring-1 ring-sky-600/20"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">
                          {p.numero_pedido}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${estiloBadgeStatus(
                            p.situacao_geral
                          )}`}
                        >
                          {formatarRotulo(p.situacao_geral)}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-600">
                        {p.pais_origem} · {p.modal}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:col-span-2">
            {carregandoDetalhe && !detalhe ? (
              <p className="text-sm text-slate-500">Carregando detalhes do pedido...</p>
            ) : !detalhe ? (
              <p className="text-sm text-slate-500">
                Selecione um pedido para enviar documentos.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <h2 className="text-lg font-bold tracking-tight text-slate-900">
                      Pedido {detalhe.numero_pedido}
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
                    <div className="text-right text-xs font-medium opacity-90">
                      Obrigatórios aprovados:{" "}
                      <span className="font-semibold">
                        {obrigatoriosAprovados}/{totalObrigatorios}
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
                    const revisoesOrdenadas = [...(ultimaVersao?.revisoes ?? [])].sort(
                      (a, b) =>
                        new Date(a.revisado_em).getTime() -
                        new Date(b.revisado_em).getTime()
                    );
                    const ultimaRevisao = revisoesOrdenadas[revisoesOrdenadas.length - 1];
                    const podeEnviarPdf =
                      doc.status !== "APROVADO" && doc.status !== "EM_ANALISE";

                    return (
                      <div
                        key={doc.id}
                        className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/40 p-3.5 transition hover:border-slate-300"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900">
                              {doc.tipo_documento}
                            </span>
                            <span
                              className={`rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ${
                                doc.obrigatorio
                                  ? "bg-indigo-50 text-sky-700 ring-sky-600/15"
                                  : "bg-slate-100 text-slate-600 ring-slate-500/15"
                              }`}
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

                        {doc.status === "REJEITADO" && ultimaRevisao?.motivo && (
                          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
                            <span className="font-semibold">Motivo da rejeição:</span>{" "}
                            {ultimaRevisao.motivo}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-600">
                          <div className="flex flex-wrap items-center gap-3">
                            {ultimaVersao ? (
                              <button
                                type="button"
                                disabled={visualizandoVersaoId === ultimaVersao.id}
                                onClick={() => handleVisualizarPdf(ultimaVersao.id)}
                                className="cursor-pointer font-medium text-sky-700 underline-offset-2 hover:text-sky-800 hover:underline disabled:opacity-50"
                              >
                                {visualizandoVersaoId === ultimaVersao.id
                                  ? "Abrindo..."
                                  : "Visualizar PDF"}
                              </button>
                            ) : (
                              <span className="text-slate-500">Nenhum PDF enviado</span>
                            )}

                            {doc.versoes.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setDocHistorico(doc)}
                                className="cursor-pointer font-medium text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline"
                              >
                                Histórico ({doc.versoes.length})
                              </button>
                            )}
                          </div>

                          {podeEnviarPdf && (
                            <label className="cursor-pointer rounded-lg bg-sky-700 px-3 py-1.5 font-medium text-white transition hover:bg-sky-800 focus-within:ring-2 focus-within:ring-sky-600/30">
                              {enviandoTipo === doc.tipo_documento
                                ? "Enviando..."
                                : ultimaVersao
                                  ? "Reenviar PDF"
                                  : "Enviar PDF"}
                              <input
                                type="file"
                                accept="application/pdf"
                                className="hidden"
                                disabled={enviandoTipo === doc.tipo_documento}
                                onChange={(e) => handleUpload(doc.tipo_documento, e)}
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </section>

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
                versaoAtivaId={visualizandoVersaoId}
                onVisualizarPdf={handleVisualizarPdf}
              />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
