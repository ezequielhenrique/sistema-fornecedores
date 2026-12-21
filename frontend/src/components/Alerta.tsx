"use client";

import { useEffect } from "react";

interface Props {
  mensagem: string;
  tipo?: "erro" | "sucesso";
  onFechar: () => void;
}

export function Alerta({
  mensagem,
  tipo = "erro",
  onFechar,
}: Props) {
  useEffect(() => {
    if (!mensagem) return;
    function aoPressionarTecla(e: KeyboardEvent) {
      if (e.key === "Escape") onFechar();
    }
    window.addEventListener("keydown", aoPressionarTecla);
    return () => window.removeEventListener("keydown", aoPressionarTecla);
  }, [mensagem, onFechar]);

  if (!mensagem) return null;

  const isErro = tipo === "erro";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
      onClick={onFechar}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full max-w-md rounded border bg-white p-5 shadow-lg space-y-4 ${
          isErro ? "border-red-300" : "border-green-300"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h3
              className={`text-sm font-semibold ${
                isErro ? "text-red-700" : "text-green-700"
              }`}
            >
              {isErro ? "Erro" : "Aviso"}
            </h3>
            <p className="text-sm text-gray-800">{mensagem}</p>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar"
            className="text-xs text-gray-500 hover:text-black"
          >
            ✕
          </button>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onFechar}
            className={`rounded px-4 py-1.5 text-xs font-medium text-white ${
              isErro ? "bg-red-600 hover:bg-red-700" : "bg-black hover:bg-gray-800"
            }`}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
