"use client";

import { useRouter } from "next/navigation";
import { limparSessao } from "@/lib/api";

export default function AcessoNegadoPage() {
  const router = useRouter();

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-lg space-y-6 rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-rose-700 ring-1 ring-rose-600/15">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
            Permissão insuficiente
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Acesso negado
          </h1>
          <p className="text-sm text-slate-600">
            Seu perfil atual não tem permissão para acessar esta área.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => router.back()}
            className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
          >
            Voltar
          </button>
          <button
            type="button"
            onClick={() => {
              limparSessao();
              router.replace("/");
            }}
            className="cursor-pointer rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-800 focus:outline-none focus:ring-2 focus:ring-sky-600/30"
          >
            Trocar conta
          </button>
        </div>
      </div>
    </main>
  );
}
