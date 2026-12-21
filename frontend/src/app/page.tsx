"use client";

import { SubmitEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { loginApi, salvarSessao } from "@/lib/api";
import { Alerta } from "@/components/Alerta";

export default function HomePage() {
  const router = useRouter();

  const [aba, setAba] = useState<"fornecedor" | "compras">("fornecedor");
  const [email, setEmail] = useState("exemplo@fornecedor.com");
  const [senha, setSenha] = useState("senha123");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  function trocarAba(nova: "fornecedor" | "compras") {
    setAba(nova);
    setErro("");
    if (nova === "fornecedor") {
      setEmail("exemplo@fornecedor.com");
    } else {
      setEmail("aprovador@moura.com");
    }
    setSenha("senha123");
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    setErro("");
    setCarregando(true);

    try {
      const sessao = await loginApi(aba, email, senha);
      salvarSessao(sessao);
      router.push(aba === "fornecedor" ? "/fornecedor" : "/compras");

    } catch (err) {
      setErro(err instanceof Error ? err.message : "Falha no login");

    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="max-w-md mx-auto p-8 space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">Portal Documental</h1>
        <p className="text-sm text-gray-600">
          Envio de documentos comerciais/logísticos e conferência pela equipe de Compras.
        </p>
      </header>

      <div className="grid grid-cols-2 border rounded overflow-hidden">
        <button
          type="button"
          onClick={() => trocarAba("fornecedor")}
          className={`p-2 text-sm font-medium ${aba === "fornecedor" ? "bg-black text-white" : "bg-gray-100"}`}
        >
          Fornecedor
        </button>
        <button
          type="button"
          onClick={() => trocarAba("compras")}
          className={`p-2 text-sm font-medium ${aba === "compras" ? "bg-black text-white" : "bg-gray-100"}`}
        >
          Equipe de Compras
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 border rounded p-5">
        <div className="space-y-1">
          <label className="text-sm block">E-mail</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border rounded px-3 py-2"
            required
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm block">Senha</label>
          <input
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className="w-full border rounded px-3 py-2"
            required
          />
        </div>

        <Alerta tipo="erro" mensagem={erro} onFechar={() => setErro("")} />

        <button
          type="submit"
          disabled={carregando}
          className="w-full bg-black text-white rounded py-2 text-sm font-medium"
        >
          {carregando ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </main>
  );
}
