"use client";

import { DocumentoItem } from "@/types/pedidos";

type EventoTimeline =
  | {
      kind: "ENVIO";
      chave: string;
      versaoId: number;
      numeroVersao: number;
      nomeArquivo: string;
      data: string;
    }
  | {
      kind: "REVISAO";
      chave: string;
      versaoId: number;
      numeroVersao: number;
      decisao: "APROVADO" | "REJEITADO";
      motivo: string | null;
      data: string;
    };

function buildTimeline(doc: DocumentoItem): EventoTimeline[] {
  const versoesAsc = [...doc.versoes].sort(
    (a, b) => a.numero_versao - b.numero_versao
  );
  const eventos: EventoTimeline[] = [];

  for (const v of versoesAsc) {
    eventos.push({
      kind: "ENVIO",
      chave: `envio-${v.id}`,
      versaoId: v.id,
      numeroVersao: v.numero_versao,
      nomeArquivo: v.nome_arquivo,
      data: v.enviado_em,
    });

    const revisoesAsc = [...v.revisoes].sort(
      (a, b) =>
        new Date(a.revisado_em).getTime() - new Date(b.revisado_em).getTime()
    );

    for (const r of revisoesAsc) {
      eventos.push({
        kind: "REVISAO",
        chave: `rev-${r.id}`,
        versaoId: v.id,
        numeroVersao: v.numero_versao,
        decisao: r.decisao,
        motivo: r.motivo,
        data: r.revisado_em,
      });
    }
  }

  return eventos;
}

function formatarData(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function estiloEvento(ev: EventoTimeline): {
  ponto: string;
  cartao: string;
  badge: string;
  rotulo: string;
} {
  if (ev.kind === "ENVIO") {
    return {
      ponto: "bg-sky-600 ring-4 ring-sky-100",
      cartao: "border-slate-200 bg-slate-50/60",
      badge: "border-sky-200 bg-sky-50 text-sky-700",
      rotulo: "Envio",
    };
  }

  if (ev.decisao === "APROVADO") {
    return {
      ponto: "bg-emerald-600 ring-4 ring-emerald-100",
      cartao: "border-emerald-200/80 bg-emerald-50/50",
      badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
      rotulo: "Aprovado",
    };
  }

  return {
    ponto: "bg-rose-600 ring-4 ring-rose-100",
    cartao: "border-rose-200/80 bg-rose-50/50",
    badge: "border-rose-200 bg-rose-50 text-rose-700",
    rotulo: "Rejeitado",
  };
}

interface Props {
  doc: DocumentoItem;
  versaoAtivaId?: number | null;
  onVisualizarPdf: (versaoId: number) => void;
}

export function HistoricoDocumento({
  doc,
  versaoAtivaId,
  onVisualizarPdf,
}: Props) {
  if (doc.versoes.length === 0) return null;

  const timeline = buildTimeline(doc);

  return (
    <div className="pt-1 text-xs">
      <ol className="relative ml-2.5 space-y-3 border-l border-slate-200 pl-5">
        {timeline.map((ev) => {
          const estilo = estiloEvento(ev);

          return (
            <li key={ev.chave} className="relative">
              <span
                aria-hidden="true"
                className={`absolute -left-[25px] top-3.5 h-2.5 w-2.5 rounded-full ${estilo.ponto}`}
              />

              <div
                className={`space-y-1.5 rounded-lg border p-3 transition ${estilo.cartao}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${estilo.badge}`}
                    >
                      {estilo.rotulo}
                    </span>
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
                      v{ev.numeroVersao}
                    </span>
                  </div>
                  <time className="text-[11px] font-medium text-slate-500">
                    {formatarData(ev.data)}
                  </time>
                </div>

                {ev.kind === "ENVIO" ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <p className="text-slate-700">
                      Arquivo:{" "}
                      <span className="font-semibold text-slate-900">
                        {ev.nomeArquivo}
                      </span>
                    </p>
                    <button
                      type="button"
                      disabled={versaoAtivaId === ev.versaoId}
                      onClick={() => onVisualizarPdf(ev.versaoId)}
                      className="cursor-pointer rounded-md border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-medium text-sky-700 transition hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {versaoAtivaId === ev.versaoId
                        ? "Abrindo..."
                        : "Visualizar PDF"}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1 pt-0.5 text-slate-700">
                    <p className="font-medium text-slate-900">
                      Decisão da revisão:{" "}
                      <span
                        className={
                          ev.decisao === "REJEITADO"
                            ? "font-semibold text-rose-700"
                            : "font-semibold text-emerald-700"
                        }
                      >
                        {estilo.rotulo}
                      </span>
                    </p>
                    {ev.motivo && (
                      <p className="rounded-md border border-rose-200/80 bg-white/80 px-2.5 py-1.5 text-rose-800">
                        <span className="font-semibold">Motivo:</span> {ev.motivo}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
