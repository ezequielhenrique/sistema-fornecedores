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
    if (!s || s.perfil !== "FORNECEDOR") {
      router.replace("/");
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

  return (
    <main className="max-w-6xl mx-auto p-6 space-y-6">
      <header className="flex items-center justify-between border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold">Área do Fornecedor</h1>
          <p className="text-sm text-gray-600">
            {sessao?.nome} ({sessao?.email})
          </p>
        </div>
        <button
          type="button"
          onClick={sair}
          className="border rounded px-3 py-1.5 text-sm hover:bg-gray-50"
        >
          Sair
        </button>
      </header>

      <Alerta tipo="erro" mensagem={erro} onFechar={() => setErro("")} />
      <Alerta tipo="sucesso" mensagem={mensagem} onFechar={() => setMensagem("")}/>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="border rounded p-4 space-y-2">
          <h2 className="font-semibold">Meus pedidos</h2>
          {carregandoPedidos && pedidos.length === 0 ? (
            <p className="text-sm text-gray-500">Carregando pedidos...</p>
          ) : pedidos.length === 0 ? (
            <p className="text-sm text-gray-500">Nenhum pedido encontrado.</p>
          ) : (
            pedidos.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setErro("");
                  if (sessao) {
                    carregarDetalhe(sessao, p.id).catch((e) =>
                      setErro(e instanceof Error ? e.message : "Erro ao carregar detalhe")
                    );
                  }
                }}
                className={`w-full text-left border rounded p-3 text-sm transition-colors ${
                  detalhe?.id === p.id ? "border-black bg-gray-50" : "hover:bg-gray-50/60"
                }`}
              >
                <div className="font-medium">{p.numero_pedido}</div>
                <div className="text-gray-600">
                  {p.pais_origem} · {p.modal} ·{" "}
                  {formatarRotulo(p.situacao_geral) ?? p.situacao_geral}
                </div>
              </button>
            ))
          )}
        </div>

        <div className="md:col-span-2 border rounded p-4 space-y-4">
          {carregandoDetalhe && !detalhe ? (
            <p className="text-sm text-gray-500">Carregando detalhes do pedido...</p>
          ) : !detalhe ? (
            <p className="text-sm text-gray-500">
              Selecione um pedido para enviar documentos.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <div>
                  <h2 className="font-semibold text-lg">
                    Pedido {detalhe.numero_pedido}
                  </h2>
                  <p className="text-sm text-gray-600">
                    {detalhe.fornecedor} · {detalhe.pais_origem} · {detalhe.modal} ·{" "}
                    {new Date(`${detalhe.data_pedido}T00:00:00`).toLocaleDateString("pt-BR")}
                  </p>
                </div>
                <span className="text-xs font-medium px-2.5 py-1 rounded bg-gray-100">
                  {formatarRotulo(detalhe.situacao_geral) ?? detalhe.situacao_geral}
                </span>
              </div>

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
                    <div key={doc.id} className="border rounded p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="font-medium">{doc.tipo_documento}</span>{" "}
                          <span className="text-xs text-gray-500">
                            ({doc.obrigatorio ? "Obrigatório" : "Opcional"})
                          </span>
                        </div>
                        <span className="text-xs font-semibold">
                          {formatarRotulo(doc.status) ?? doc.status}
                        </span>
                      </div>

                      {doc.status === "REJEITADO" && ultimaRevisao?.motivo && (
                        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded p-2">
                          Motivo da rejeição: {ultimaRevisao.motivo}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-gray-600">
                        <div className="flex flex-wrap items-center gap-3">
                          {ultimaVersao ? (
                            <button
                              type="button"
                              disabled={visualizandoVersaoId === ultimaVersao.id}
                              onClick={() => handleVisualizarPdf(ultimaVersao.id)}
                              className="underline text-black hover:opacity-75 disabled:opacity-50"
                            >
                              {visualizandoVersaoId === ultimaVersao.id
                                ? "Abrindo..."
                                : "Visualizar PDF"}
                            </button>
                          ) : (
                            <span>Nenhum PDF enviado</span>
                          )}

                          {doc.versoes.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setDocHistorico(doc)}
                              className="underline text-gray-700 hover:text-black"
                            >
                              Histórico ({doc.versoes.length})
                            </button>
                          )}
                        </div>

                        {podeEnviarPdf && (
                          <label className="cursor-pointer border rounded px-3 py-1.5 text-black bg-gray-50 hover:bg-gray-100">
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
                  Pedido {detalhe?.numero_pedido} ·{" "}
                  {formatarRotulo(docHistorico.status)}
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
              versaoAtivaId={visualizandoVersaoId}
              onVisualizarPdf={handleVisualizarPdf}
            />
          </div>
        </div>
      )}
    </main>
  );
}
