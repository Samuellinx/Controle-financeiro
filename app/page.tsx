import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BarChart3, ShieldCheck, WalletCards } from "lucide-react";

import { auth } from "@/auth";

export default async function Home() {
  const session = await auth();
  const ctaHref = session?.user ? "/dashboard" : "/login";
  const ctaLabel = session?.user ? "Abrir dashboard" : "Entrar com Google";

  return (
    <main className="bg-white">
      <section className="relative flex min-h-[72vh] items-center overflow-hidden bg-zinc-950">
        <Image
          src="https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1800&q=80"
          alt="Mesa com planilhas financeiras e calculadora"
          fill
          priority
          className="object-cover opacity-45"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-zinc-950/45" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase text-emerald-200">
              Controle pessoal de gastos
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-tight text-white sm:text-5xl">
              Decisoes melhores com seus gastos organizados.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-zinc-100">
              Registre despesas e receitas, acompanhe categorias, veja graficos e mantenha seu historico privado com login Google.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href={ctaHref}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                {ctaLabel}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link
                href="#recursos"
                className="inline-flex min-h-11 items-center justify-center rounded-md border border-white/60 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                Ver recursos
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="recursos" className="border-b border-zinc-200 bg-zinc-50 py-12">
        <div className="mx-auto grid max-w-7xl gap-5 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
          {[
            {
              icon: WalletCards,
              title: "Lancamentos completos",
              text: "Titulo, valor, data, categoria, observacoes, pagamento, tipo e status em um unico fluxo.",
            },
            {
              icon: BarChart3,
              title: "Dashboard mensal",
              text: "Resumo do mes, da semana, por categoria e por forma de pagamento.",
            },
            {
              icon: ShieldCheck,
              title: "Dados privados",
              text: "Rotas protegidas, sessao persistida no banco e acesso isolado por usuario.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="rounded-lg border border-zinc-200 bg-white p-5">
                <Icon className="text-emerald-700" size={24} aria-hidden="true" />
                <h2 className="mt-4 text-lg font-semibold text-zinc-950">{item.title}</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-600">{item.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            <div>
              <p className="text-3xl font-semibold text-zinc-950">3</p>
              <p className="mt-1 text-sm text-zinc-600">CRUDs principais: gastos, categorias e perfil.</p>
            </div>
            <div>
              <p className="text-3xl font-semibold text-zinc-950">100%</p>
              <p className="mt-1 text-sm text-zinc-600">Dados persistidos em PostgreSQL com Prisma.</p>
            </div>
            <div>
              <p className="text-3xl font-semibold text-zinc-950">OAuth</p>
              <p className="mt-1 text-sm text-zinc-600">Login e logout com Google via Auth.js.</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
