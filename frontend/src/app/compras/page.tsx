"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, lerSessao, limparSessao } from "@/lib/api";
import { PedidoDetalhe, PedidoResumo, SessaoUsuario } from "@/types/pedidos";

export default function ComprasPage() {
  const router = useRouter();
  const [sessao, setSessao] = useState<SessaoUsuario | null>(null);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  useEffect(() => {
      const s = lerSessao();
      if (!s || s.perfil !== "EQUIPE_COMPRAS") {
        router.replace("/");
        return;
      }
      setSessao(s);

    }, [router]);

  function sair() {
    limparSessao();
    router.push("/");
  }

  return (
    <main className="max-w-7xl mx-auto p-6 space-y-6">
      <header className="flex items-center justify-between border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold">Área da Equipe de Compras</h1>
          <p className="text-sm text-gray-600">{sessao?.nome} ({sessao?.email})</p>
        </div>
        <button onClick={sair} className="border rounded px-3 py-1.5 text-sm">
          Sair
        </button>
      </header>

      {erro && <p className="text-sm text-red-600">{erro}</p>}
      {mensagem && <p className="text-sm text-green-700">{mensagem}</p>}

    </main>
  );
}
