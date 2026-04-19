import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

import { updateProfile } from "@/app/(app)/profile/actions";
import { ProfileForm } from "@/components/profile-form";
import { formatCurrency } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = {
  title: "Perfil",
};

export default async function ProfilePage() {
  const userId = await requireUserId();
  const [user, totals] = await Promise.all([
    prisma.user.findUnique({
      where: {
        id: userId,
      },
      include: {
        accounts: true,
        _count: {
          select: {
            categories: true,
            expenses: true,
          },
        },
      },
    }),
    prisma.expense.groupBy({
      by: ["type"],
      where: {
        userId,
        status: {
          not: "CANCELLED",
        },
      },
      _sum: {
        amount: true,
      },
    }),
  ]);

  if (!user) {
    notFound();
  }

  const totalExpenses = totals
    .filter((item) => item.type === "EXPENSE")
    .reduce((sum, item) => sum + Number(item._sum.amount ?? 0), 0);
  const totalIncome = totals
    .filter((item) => item.type === "INCOME")
    .reduce((sum, item) => sum + Number(item._sum.amount ?? 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-zinc-950">Perfil</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Gerencie seus dados basicos e confira o resumo da conta.
        </p>
      </div>

      <section className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <aside className="rounded-lg border border-zinc-200 bg-white p-5">
          <div className="flex items-center gap-4">
            {user.image ? (
              <Image
                src={user.image}
                alt={user.name ?? "Usuario"}
                width={72}
                height={72}
                className="rounded-md"
              />
            ) : (
              <div className="flex size-16 items-center justify-center rounded-md bg-emerald-100 text-xl font-semibold text-emerald-800">
                {user.name?.charAt(0) ?? "U"}
              </div>
            )}
            <div>
              <h2 className="font-semibold text-zinc-950">{user.name ?? "Usuario"}</h2>
              <p className="mt-1 text-sm text-zinc-600">{user.email}</p>
            </div>
          </div>
          <dl className="mt-6 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-600">Login</dt>
              <dd className="font-medium text-zinc-950">
                {user.accounts[0]?.provider ?? "google"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-600">Categorias</dt>
              <dd className="font-medium text-zinc-950">{user._count.categories}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-600">Lancamentos</dt>
              <dd className="font-medium text-zinc-950">{user._count.expenses}</dd>
            </div>
          </dl>
        </aside>

        <div className="space-y-5">
          <ProfileForm name={user.name} action={updateProfile} />
          <div className="grid gap-4 md:grid-cols-3">
            <ProfileMetric label="Receitas registradas" value={formatCurrency(totalIncome)} />
            <ProfileMetric label="Despesas registradas" value={formatCurrency(totalExpenses)} />
            <ProfileMetric label="Saldo historico" value={formatCurrency(totalIncome - totalExpenses)} />
          </div>
        </div>
      </section>
    </div>
  );
}

function ProfileMetric({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-lg border border-zinc-200 bg-white p-5">
      <p className="text-sm text-zinc-600">{label}</p>
      <p className="mt-2 text-xl font-semibold text-zinc-950">{value}</p>
    </article>
  );
}
