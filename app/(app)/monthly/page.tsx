import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Edit, Plus } from "lucide-react";

import { createMonthlyEntry, deleteMonthlyEntry } from "@/app/(app)/monthly/actions";
import { MonthlyEntryForm } from "@/components/monthly-entry-form";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { EmptyState } from "@/components/ui/empty-state";
import type { ExpenseTypeValue } from "@/lib/constants";
import {
  getExpenseStatusLabel,
  getExpenseTypeLabel,
  getPaymentMethodLabel,
} from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { excludeReserveCategories, isReserveEntry } from "@/lib/reserve";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = {
  title: "Mensal",
};

type MonthlyPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function MonthlyPage({ searchParams }: MonthlyPageProps) {
  const userId = await requireUserId();
  const params = await searchParams;
  const month = normalizeMonth(getSingleParam(params.month));
  const { start, end } = getMonthRangeFromParam(month);
  const previousMonth = shiftMonth(month, -1);
  const nextMonth = shiftMonth(month, 1);

  const [categories, entries] = await Promise.all([
    prisma.category.findMany({
      where: { userId },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    }),
    prisma.expense.findMany({
      where: {
        userId,
        date: {
          gte: start,
          lt: end,
        },
      },
      include: {
        category: true,
      },
      orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    }),
  ]);

  const monthlyEntries = entries.filter((entry) => !isReserveEntry(entry));
  const activeEntries = monthlyEntries.filter((entry) => entry.status !== "CANCELLED");
  const expenses = activeEntries.filter((entry) => entry.type === "EXPENSE");
  const income = activeEntries.filter((entry) => entry.type === "INCOME");
  const pendingExpenses = expenses.filter((entry) => entry.status === "PENDING");
  const totalExpenses = sumEntries(expenses);
  const totalIncome = sumEntries(income);
  const pendingTotal = sumEntries(pendingExpenses);
  const balance = totalIncome - totalExpenses;
  const byPerson = groupByPerson(activeEntries);
  const monthLabel = monthFormatter.format(start);
  const defaultDay = getDefaultDay(month);
  const monthlyCategories = excludeReserveCategories(categories);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase text-emerald-700">
            Controle mes a mes
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-zinc-950">Mensal</h1>
          <p className="mt-2 text-sm leading-6 text-zinc-600">
            Cadastre e acompanhe lancamentos por mes, no mesmo fluxo da planilha.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Link
            href={`/monthly?month=${previousMonth}`}
            className="inline-flex min-h-10 items-center justify-center rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-100"
          >
            <ArrowLeft className="mr-2 size-4" aria-hidden="true" />
            Mes anterior
          </Link>
          <form key={month} action="/monthly" className="flex gap-2">
            <input
              type="month"
              name="month"
              defaultValue={month}
              className="min-h-10 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
            />
            <button
              type="submit"
              className="inline-flex min-h-10 items-center justify-center rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-strong"
            >
              Abrir
            </button>
          </form>
          <Link
            href={`/monthly?month=${nextMonth}`}
            className="inline-flex min-h-10 items-center justify-center rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-100"
          >
            Proximo mes
            <ArrowRight className="ml-2 size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <FeedbackMessage params={params} />

      <section className="rounded-lg border border-zinc-200 bg-white p-5">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-semibold capitalize text-zinc-950">{monthLabel}</h2>
            <p className="mt-1 text-sm text-zinc-600">
              {monthlyEntries.length} lancamento{monthlyEntries.length === 1 ? "" : "s"} no periodo.
            </p>
          </div>
          <Link
            href={`/expenses/new`}
            className="inline-flex min-h-10 items-center justify-center rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-100"
          >
            <Plus className="mr-2 size-4" aria-hidden="true" />
            Cadastro completo
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Summary label="Receitas" value={formatCurrency(totalIncome)} tone="green" />
        <Summary label="Despesas" value={formatCurrency(totalExpenses)} tone="red" />
        <Summary
          label="Saldo"
          value={formatCurrency(balance)}
          tone={balance >= 0 ? "green" : "red"}
        />
        <Summary label="Pendentes" value={formatCurrency(pendingTotal)} tone="amber" />
      </section>

      <MonthlyEntryForm
        action={createMonthlyEntry}
        categories={monthlyCategories.map((category) => ({
          id: category.id,
          name: category.name,
          type: category.type as ExpenseTypeValue,
        }))}
        month={month}
        defaultDay={defaultDay}
      />

      {byPerson.length ? (
        <section className="grid gap-4 md:grid-cols-3">
          {byPerson.map((item) => (
            <article key={item.person} className="rounded-lg border border-zinc-200 bg-white p-5">
              <p className="text-sm text-zinc-600">{item.person}</p>
              <p className="mt-2 text-xl font-semibold text-zinc-950">
                {formatCurrency(item.income - item.expenses)}
              </p>
              <p className="mt-1 text-sm text-zinc-500">
                Receitas {formatCurrency(item.income)} - Despesas {formatCurrency(item.expenses)}
              </p>
            </article>
          ))}
        </section>
      ) : null}

      {monthlyEntries.length ? (
        <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
          <div className="border-b border-zinc-100 p-5">
            <h2 className="text-base font-semibold text-zinc-950">Lancamentos do mes</h2>
            <p className="text-sm text-zinc-600">
              Visao mensal para conferir contas fixas, flutuantes e receitas.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-sm">
              <thead className="bg-zinc-50 text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Dia</th>
                  <th className="px-4 py-3">Titulo</th>
                  <th className="px-4 py-3">Categoria</th>
                  <th className="px-4 py-3">Pessoa</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Pagamento</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Valor</th>
                  <th className="px-4 py-3 text-right">Acoes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {monthlyEntries.map((entry) => (
                  <tr key={entry.id} className="align-top">
                    <td className="px-4 py-4 text-zinc-700">{formatDate(entry.date)}</td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-zinc-950">{entry.title}</p>
                      {entry.installment ? (
                        <p className="mt-1 text-xs text-zinc-500">{entry.installment}</p>
                      ) : null}
                      {entry.notes ? (
                        <p className="mt-1 max-w-xs text-xs leading-5 text-zinc-500">
                          {entry.notes}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center gap-2 text-zinc-700">
                        <span
                          className="size-3 rounded-sm"
                          style={{ backgroundColor: entry.category?.color ?? "#a1a1aa" }}
                          aria-hidden="true"
                        />
                        {entry.category?.name ?? "Sem categoria"}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-zinc-700">{entry.person ?? "-"}</td>
                    <td className="px-4 py-4 text-zinc-700">
                      {getExpenseTypeLabel(entry.type)}
                    </td>
                    <td className="px-4 py-4 text-zinc-700">
                      {getPaymentMethodLabel(entry.paymentMethod)}
                    </td>
                    <td className="px-4 py-4 text-zinc-700">
                      {getExpenseStatusLabel(entry.status)}
                    </td>
                    <td
                      className={
                        entry.type === "EXPENSE"
                          ? "px-4 py-4 text-right font-semibold text-red-700"
                          : "px-4 py-4 text-right font-semibold text-emerald-700"
                      }
                    >
                      {entry.type === "EXPENSE" ? "-" : "+"}
                      {formatCurrency(Number(entry.amount))}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/expenses/${entry.id}/edit`}
                          className="inline-flex min-h-9 items-center justify-center gap-1 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-100"
                        >
                          <Edit size={15} aria-hidden="true" />
                          Editar
                        </Link>
                        <form action={deleteMonthlyEntry}>
                          <input type="hidden" name="id" value={entry.id} />
                          <input type="hidden" name="month" value={month} />
                          <ConfirmSubmitButton message={`Excluir ${entry.title}?`}>
                            Excluir
                          </ConfirmSubmitButton>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <EmptyState
          title="Nenhum lancamento neste mes"
          description="Use o formulario mensal para cadastrar contas fixas, despesas flutuantes e receitas."
        />
      )}
    </div>
  );
}

function Summary({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "green" | "red" | "cyan" | "amber";
}) {
  const toneClass = {
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-red-50 text-red-700",
    cyan: "bg-cyan-50 text-cyan-700",
    amber: "bg-amber-50 text-amber-700",
  }[tone];

  return (
    <article className="rounded-lg border border-zinc-200 bg-white p-5">
      <span className={`rounded-md px-2 py-1 text-xs font-medium ${toneClass}`}>
        {label}
      </span>
      <p className="mt-3 text-2xl font-semibold text-zinc-950">{value}</p>
    </article>
  );
}

function getSingleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value ?? "";
}

function normalizeMonth(value: string) {
  if (/^\d{4}-\d{2}$/.test(value)) {
    return value;
  }

  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function getMonthRangeFromParam(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  const start = new Date(Date.UTC(year, monthNumber - 1, 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthNumber, 1, 0, 0, 0));

  return { start, end };
}

function shiftMonth(month: string, offset: number) {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + offset, 1, 0, 0, 0));

  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function getDefaultDay(month: string) {
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  if (month === currentMonth) {
    return now.getDate();
  }

  return 1;
}

const monthFormatter = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

type MonthlyEntry = Awaited<ReturnType<typeof prisma.expense.findMany>>[number] & {
  category: { name: string; color: string } | null;
};

function sumEntries(entries: Array<{ amount: unknown }>) {
  return entries.reduce((total, entry) => total + Number(entry.amount), 0);
}

function groupByPerson(entries: MonthlyEntry[]) {
  const grouped = new Map<string, { person: string; income: number; expenses: number }>();

  for (const entry of entries) {
    const person = entry.person?.trim() || "Sem pessoa";
    const current = grouped.get(person) ?? { person, income: 0, expenses: 0 };

    if (entry.type === "INCOME") {
      current.income += Number(entry.amount);
    } else {
      current.expenses += Number(entry.amount);
    }

    grouped.set(person, current);
  }

  return Array.from(grouped.values()).sort((a, b) => a.person.localeCompare(b.person));
}

function FeedbackMessage({
  params,
}: {
  params: Record<string, string | string[] | undefined>;
}) {
  const created = getSingleParam(params.created);
  const deleted = getSingleParam(params.deleted);
  const message =
    (created && "Lancamento adicionado ao mes.") ||
    (deleted && "Lancamento removido do mes.");

  if (!message) {
    return null;
  }

  return (
    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
      {message}
    </div>
  );
}
