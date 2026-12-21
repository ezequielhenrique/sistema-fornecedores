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
    <div className="space-y-2 pt-2 text-xs">
      <ol className="relative ml-2 pl-4 space-y-2.5">
        {timeline.map((ev) => (
          <li key={ev.chave} className="space-y-0.5">
            <div className="text-[11px] text-gray-500">
              {formatarData(ev.data)} · v{ev.numeroVersao}
            </div>

            {ev.kind === "ENVIO" ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-gray-800">
                  Enviado: <strong>{ev.nomeArquivo}</strong>
                </span>
                <button
                  type="button"
                  disabled={versaoAtivaId === ev.versaoId}
                  onClick={() => onVisualizarPdf(ev.versaoId)}
                  className="underline text-black disabled:opacity-50"
                >
                  {versaoAtivaId === ev.versaoId
                    ? "Abrindo..."
                    : "Visualizar PDF"}
                </button>
              </div>
            ) : (
              <div className="text-gray-800">
                <span
                  className={
                    ev.decisao === "REJEITADO"
                      ? "font-semibold text-red-700"
                      : "font-semibold text-green-700"
                  }
                >
                  {ev.decisao}
                </span>
                {ev.motivo && (
                  <span className="text-gray-600"> — {ev.motivo}</span>
                )}
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
