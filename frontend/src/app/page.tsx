"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { loginApi, salvarSessao } from "@/lib/api";
import { Alerta } from "@/components/Alerta";

export default function HomePage() {
  const router = useRouter();

  const [aba, setAba] = useState<"fornecedor" | "compras">("fornecedor");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  function trocarAba(nova: "fornecedor" | "compras") {
    setAba(nova);
    setEmail("");
    setSenha("");
    setErro("");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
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
    <main className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <header className="space-y-1.5 text-center">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-sky-700 bg-sky-100 px-2.5 py-0.5 rounded-full">
            Comércio Exterior
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Gestão Documental
          </h1>
          <p className="text-sm text-slate-600">
            Envio de documentos por fornecedores e conferência pela equipe de Compras.
          </p>
        </header>

        <div
          role="tablist"
          aria-label="Tipo de acesso"
          className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/80 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={aba === "fornecedor"}
            onClick={() => trocarAba("fornecedor")}
            className={`rounded-md py-2 text-sm font-medium transition cursor-pointer ${
              aba === "fornecedor"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Fornecedor
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={aba === "compras"}
            onClick={() => trocarAba("compras")}
            className={`rounded-md py-2 text-sm font-medium transition cursor-pointer ${
              aba === "compras"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Equipe de Compras
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="senha" className="block text-sm font-medium text-slate-700">
              Senha
            </label>
            <input
              id="senha"
              type="password"
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
              required
            />
          </div>

          <Alerta tipo="erro" mensagem={erro} onFechar={() => setErro("")} />

          <button
            type="submit"
            disabled={carregando}
            className="w-full rounded-lg bg-sky-700 py-2.5 text-sm font-medium text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {carregando ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </main>
  );
}
