"use client";

import { useRouter } from "next/navigation";
import { limparSessao } from "@/lib/api";

export default function AcessoNegadoPage() {
  const router = useRouter();

  return (
    <main className="max-w-lg mx-auto p-8 mt-12 border rounded space-y-4 text-center">
      <h1 className="text-xl font-bold text-red-700">Acesso negado</h1>
      <p className="text-sm text-gray-600">
        Seu perfil atual não tem permissão para acessar esta área.
      </p>
      <div className="flex justify-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="border rounded px-4 py-1.5 text-sm hover:bg-gray-50"
        >
          Voltar
        </button>
        <button
          type="button"
          onClick={() => {
            limparSessao();
            router.replace("/");
          }}
          className="bg-black text-white rounded px-4 py-1.5 text-sm"
        >
          Trocar conta
        </button>
      </div>
    </main>
  );
}
