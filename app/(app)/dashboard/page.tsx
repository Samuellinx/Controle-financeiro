import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, CircleDollarSign, Plus, Wallet } from "lucide-react";

import { DashboardCharts } from "@/components/dashboard-charts";
import { EmptyState } from "@/components/ui/empty-state";
import { getPaymentMethodLabel } from "@/lib/constants";
import { formatCurrency, getMonthRange, getWeekRange, monthFormatter } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { isReserveEntry } from "@/lib/reserve";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const userId = await requireUserId();
  const monthRange = getMonthRange();
  const weekRange = getWeekRange();

  const [monthEntries, weekEntries, totalCategories, pendingEntries] = await Promise.all([
    prisma.expense.findMany({
      where: {
        userId,
        date: {
          gte: monthRange.start,
          lt: monthRange.end,
        },
        status: {
          not: "CANCELLED",
        },
      },
      include: {
        category: {
          select: {
            name: true,
            color: true,
          },
        },
      },
      orderBy: {
        date: "asc",
      },
    }),
    prisma.expense.findMany({
      where: {
        userId,
        type: "EXPENSE",
        status: {
          not: "CANCELLED",
        },
        date: {
          gte: weekRange.start,
          lt: weekRange.end,
        },
      },
      include: {
        category: {
          select: {
            name: true,
            color: true,
          },
        },
      },
    }),
    prisma.category.count({
      where: {
        userId,
      },
    }),
    prisma.expense.findMany({
      where: {
        userId,
        status: "PENDING",
      },
      include: {
        category: {
          select: {
            name: true,
            color: true,
          },
        },
      },
    }),
  ]);

  const financialMonthEntries = monthEntries.filter((entry) => !isReserveEntry(entry));
  const financialWeekEntries = weekEntries.filter((entry) => !isReserveEntry(entry));
  const financialPendingEntries = pendingEntries.filter((entry) => !isReserveEntry(entry));
  const monthlyExpenses = financialMonthEntries
    .filter((entry) => entry.type === "EXPENSE")
    .reduce((total, entry) => total + Number(entry.amount), 0);
  const monthlyIncome = financialMonthEntries
    .filter((entry) => entry.type === "INCOME")
    .reduce((total, entry) => total + Number(entry.amount), 0);
  const monthlyBalance = monthlyIncome - monthlyExpenses;
  const weeklyExpenses = financialWeekEntries.reduce(
    (total, entry) => total + Number(entry.amount),
    0,
  );
  const pendingTotal = financialPendingEntries.reduce(
    (total, entry) => total + Number(entry.amount),
    0,
  );

  const dailyData = buildDailyData(financialMonthEntries, monthRange.start, monthRange.end);
  const categoryData = buildCategoryData(financialMonthEntries);
  const paymentData = buildPaymentData(financialMonthEntries);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase text-emerald-700">
            {monthFormatter.format(new Date())}
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-zinc-950">Dashboard</h1>
          <p className="mt-2 text-sm leading-6 text-zinc-600">
            Acompanhe gastos, receitas, pendencias e categorias do periodo atual.
          </p>
        </div>
        <Link
          href="/expenses/new"
          className="inline-flex min-h-10 items-center justify-center rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-strong"
        >
          <Plus className="mr-2 size-4" aria-hidden="true" />
          Novo gasto
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Despesas do mes"
          value={formatCurrency(monthlyExpenses)}
          icon={<Wallet className="size-5" aria-hidden="true" />}
          tone="red"
        />
        <StatCard
          label="Receitas do mes"
          value={formatCurrency(monthlyIncome)}
          icon={<ArrowUpRight className="size-5" aria-hidden="true" />}
          tone="green"
        />
        <StatCard
          label="Saldo do mes"
          value={formatCurrency(monthlyBalance)}
          icon={<CircleDollarSign className="size-5" aria-hidden="true" />}
          tone={monthlyBalance >= 0 ? "green" : "red"}
        />
        <StatCard
          label="Semana atual"
          value={formatCurrency(weeklyExpenses)}
          icon={<CalendarDays className="size-5" aria-hidden="true" />}
          tone="cyan"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 bg-white p-5">
          <p className="text-sm text-zinc-600">Pendentes</p>
          <p className="mt-2 text-2xl font-semibold text-zinc-950">{formatCurrency(pendingTotal)}</p>
          <p className="mt-1 text-sm text-zinc-600">
            {financialPendingEntries.length} lancamento
            {financialPendingEntries.length === 1 ? "" : "s"} em aberto
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-5">
          <p className="text-sm text-zinc-600">Categorias cadastradas</p>
          <p className="mt-2 text-2xl font-semibold text-zinc-950">{totalCategories}</p>
          <p className="mt-1 text-sm text-zinc-600">
            Use categorias para encontrar padroes de consumo com mais rapidez.
          </p>
        </div>
      </div>

      {financialMonthEntries.length ? (
        <DashboardCharts
          categoryData={categoryData}
          dailyData={dailyData}
          paymentData={paymentData}
        />
      ) : (
        <EmptyState
          title="Nenhum lancamento neste mes"
          description="Cadastre sua primeira despesa ou receita para liberar os resumos e graficos."
          actionHref="/expenses/new"
          actionLabel="Criar lancamento"
        />
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  tone: "green" | "red" | "cyan";
}) {
  const toneClass = {
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-red-50 text-red-700",
    cyan: "bg-cyan-50 text-cyan-700",
  }[tone];

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-5">
      <div className={`flex size-10 items-center justify-center rounded-md ${toneClass}`}>
        {icon}
      </div>
      <p className="mt-4 text-sm text-zinc-600">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-zinc-950">{value}</p>
    </div>
  );
}

type MonthEntry = Awaited<
  ReturnType<typeof prisma.expense.findMany>
>[number] & {
  category: {
    name: string;
    color: string;
  } | null;
};

function buildDailyData(entries: MonthEntry[], start: Date, end: Date) {
  const data: Array<{ label: string; despesas: number; receitas: number }> = [];
  const cursor = new Date(start);

  while (cursor < end) {
    data.push({
      label: String(cursor.getUTCDate()).padStart(2, "0"),
      despesas: 0,
      receitas: 0,
    });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  for (const entry of entries) {
    const dayIndex = entry.date.getUTCDate() - 1;
    const target = data[dayIndex];

    if (!target) {
      continue;
    }

    if (entry.type === "EXPENSE") {
      target.despesas += Number(entry.amount);
    } else {
      target.receitas += Number(entry.amount);
    }
  }

  return data;
}

function buildCategoryData(entries: MonthEntry[]) {
  const categoryMap = new Map<string, { name: string; value: number; color: string }>();

  for (const entry of entries) {
    if (entry.type !== "EXPENSE") {
      continue;
    }

    const key = entry.category?.name ?? "Sem categoria";
    const current = categoryMap.get(key) ?? {
      name: key,
      value: 0,
      color: entry.category?.color ?? "#71717a",
    };
    current.value += Number(entry.amount);
    categoryMap.set(key, current);
  }

  return Array.from(categoryMap.values()).sort((a, b) => b.value - a.value);
}

function buildPaymentData(entries: MonthEntry[]) {
  const paymentMap = new Map<string, number>();

  for (const entry of entries) {
    if (entry.type !== "EXPENSE") {
      continue;
    }

    const label = getPaymentMethodLabel(entry.paymentMethod);
    paymentMap.set(label, (paymentMap.get(label) ?? 0) + Number(entry.amount));
  }

  return Array.from(paymentMap.entries()).map(([name, value]) => ({
    name,
    value,
  }));
}
