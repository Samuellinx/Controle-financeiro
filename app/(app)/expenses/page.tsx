import type { Metadata } from "next";
import Link from "next/link";
import { Edit, Plus } from "lucide-react";

import type { ExpenseStatus, ExpenseType, PaymentMethod, Prisma } from "@/generated/prisma/client";
import { deleteExpense } from "@/app/(app)/expenses/actions";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  expenseStatuses,
  expenseStatusValues,
  expenseTypes,
  expenseTypeValues,
  getExpenseStatusLabel,
  getExpenseTypeLabel,
  getPaymentMethodLabel,
  paymentMethods,
  paymentMethodValues,
} from "@/lib/constants";
import { formatCurrency, formatDate, getDateFilterRange } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { excludeReserveCategories } from "@/lib/reserve";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = {
  title: "Gastos",
};

type ExpensesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ExpensesPage({ searchParams }: ExpensesPageProps) {
  const userId = await requireUserId();
  const filters = normalizeFilters(await searchParams);

  const [categories, expenses] = await Promise.all([
    prisma.category.findMany({
      where: {
        userId,
      },
      orderBy: [
        {
          type: "asc",
        },
        {
          name: "asc",
        },
      ],
    }),
    prisma.expense.findMany({
      where: buildExpenseWhere(userId, filters),
      include: {
        category: true,
      },
      orderBy: {
        date: "desc",
      },
    }),
  ]);

  const expenseCategories = excludeReserveCategories(categories);
  const totalExpenses = expenses
    .filter((expense) => expense.type === "EXPENSE" && expense.status !== "CANCELLED")
    .reduce((sum, expense) => sum + Number(expense.amount), 0);
  const totalIncome = expenses
    .filter((expense) => expense.type === "INCOME" && expense.status !== "CANCELLED")
    .reduce((sum, expense) => sum + Number(expense.amount), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-zinc-950">Gastos</h1>
          <p className="mt-2 text-sm text-zinc-600">
            Filtre, edite e exclua seus lancamentos pessoais.
          </p>
        </div>
        <Link
          href="/expenses/new"
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-strong"
        >
          <Plus size={18} aria-hidden="true" />
          Novo gasto
        </Link>
      </div>

      <FeedbackMessage filters={filters} />

      <form className="rounded-lg border border-zinc-200 bg-white p-5" action="/expenses">
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          <div>
            <label htmlFor="from" className="text-sm font-medium text-zinc-800">
              Data inicial
            </label>
            <input
              id="from"
              name="from"
              type="date"
              defaultValue={filters.from}
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <div>
            <label htmlFor="to" className="text-sm font-medium text-zinc-800">
              Data final
            </label>
            <input
              id="to"
              name="to"
              type="date"
              defaultValue={filters.to}
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <div>
            <label htmlFor="categoryId" className="text-sm font-medium text-zinc-800">
              Categoria
            </label>
            <select
              id="categoryId"
              name="categoryId"
              defaultValue={filters.categoryId}
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">Todas</option>
              {expenseCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="paymentMethod" className="text-sm font-medium text-zinc-800">
              Pagamento
            </label>
            <select
              id="paymentMethod"
              name="paymentMethod"
              defaultValue={filters.paymentMethod}
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">Todos</option>
              {paymentMethods.map((method) => (
                <option key={method.value} value={method.value}>
                  {method.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="type" className="text-sm font-medium text-zinc-800">
              Tipo
            </label>
            <select
              id="type"
              name="type"
              defaultValue={filters.type}
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">Todos</option>
              {expenseTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="status" className="text-sm font-medium text-zinc-800">
              Status
            </label>
            <select
              id="status"
              name="status"
              defaultValue={filters.status}
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">Todos</option>
              {expenseStatuses.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <button
            type="submit"
            className="inline-flex min-h-10 items-center justify-center rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-strong"
          >
            Filtrar
          </button>
          <Link
            href="/expenses"
            className="inline-flex min-h-10 items-center justify-center rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-100"
          >
            Limpar
          </Link>
        </div>
      </form>

      <section className="grid gap-4 md:grid-cols-3">
        <Summary label="Despesas filtradas" value={formatCurrency(totalExpenses)} />
        <Summary label="Receitas filtradas" value={formatCurrency(totalIncome)} />
        <Summary label="Saldo filtrado" value={formatCurrency(totalIncome - totalExpenses)} />
      </section>

      {expenses.length ? (
        <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="bg-zinc-50 text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Titulo</th>
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3">Categoria</th>
                  <th className="px-4 py-3">Pagamento</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Valor</th>
                  <th className="px-4 py-3 text-right">Acoes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {expenses.map((expense) => (
                  <tr key={expense.id} className="align-top">
                    <td className="px-4 py-4">
                      <p className="font-medium text-zinc-950">{expense.title}</p>
                      {expense.notes ? (
                        <p className="mt-1 max-w-xs text-xs leading-5 text-zinc-500">
                          {expense.notes}
                        </p>
                      ) : null}
                      {expense.person || expense.installment ? (
                        <p className="mt-1 text-xs leading-5 text-zinc-500">
                          {[expense.person, expense.installment].filter(Boolean).join(" - ")}
                        </p>
                      ) : null}
                      {expense.sourceSheet ? (
                        <p className="mt-1 text-xs leading-5 text-zinc-400">
                          Importado de {expense.sourceSheet}
                          {expense.sourceRow ? `, linha ${expense.sourceRow}` : ""}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-4 text-zinc-700">{formatDate(expense.date)}</td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center gap-2 text-zinc-700">
                        <span
                          className="size-3 rounded-sm"
                          style={{ backgroundColor: expense.category?.color ?? "#a1a1aa" }}
                          aria-hidden="true"
                        />
                        {expense.category?.name ?? "Sem categoria"}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-zinc-700">
                      {getPaymentMethodLabel(expense.paymentMethod)}
                    </td>
                    <td className="px-4 py-4 text-zinc-700">
                      {getExpenseTypeLabel(expense.type)}
                    </td>
                    <td className="px-4 py-4 text-zinc-700">
                      {getExpenseStatusLabel(expense.status)}
                    </td>
                    <td className={expense.type === "EXPENSE" ? "px-4 py-4 text-right font-semibold text-red-700" : "px-4 py-4 text-right font-semibold text-emerald-700"}>
                      {expense.type === "EXPENSE" ? "-" : "+"}
                      {formatCurrency(Number(expense.amount))}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/expenses/${expense.id}/edit`}
                          className="inline-flex min-h-9 items-center justify-center gap-1 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-100"
                        >
                          <Edit size={15} aria-hidden="true" />
                          Editar
                        </Link>
                        <form action={deleteExpense}>
                          <input type="hidden" name="id" value={expense.id} />
                          <ConfirmSubmitButton message={`Excluir ${expense.title}?`}>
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
          title="Nenhum lancamento encontrado"
          description="Ajuste os filtros ou cadastre um novo gasto para iniciar seu historico financeiro."
          actionHref="/expenses/new"
          actionLabel="Novo gasto"
        />
      )}
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-lg border border-zinc-200 bg-white p-5">
      <p className="text-sm text-zinc-600">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-zinc-950">{value}</p>
    </article>
  );
}

function getSingleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value ?? "";
}

function normalizeFilters(searchParams: Record<string, string | string[] | undefined>) {
  return {
    from: getSingleParam(searchParams.from),
    to: getSingleParam(searchParams.to),
    categoryId: getSingleParam(searchParams.categoryId),
    paymentMethod: getSingleParam(searchParams.paymentMethod),
    type: getSingleParam(searchParams.type),
    status: getSingleParam(searchParams.status),
    created: getSingleParam(searchParams.created),
    updated: getSingleParam(searchParams.updated),
    deleted: getSingleParam(searchParams.deleted),
    error: getSingleParam(searchParams.error),
  };
}

function buildExpenseWhere(
  userId: string,
  filters: ReturnType<typeof normalizeFilters>,
): Prisma.ExpenseWhereInput {
  const where: Prisma.ExpenseWhereInput = {
    userId,
    NOT: [
      {
        title: {
          startsWith: "Reserva",
        },
      },
      {
        category: {
          is: {
            name: "Reserva",
          },
        },
      },
    ],
  };
  const dateRange = getDateFilterRange(filters.from, filters.to);

  if (dateRange.gte || dateRange.lt) {
    where.date = dateRange;
  }

  if (filters.categoryId) {
    where.categoryId = filters.categoryId;
  }

  if (paymentMethodValues.includes(filters.paymentMethod as PaymentMethod)) {
    where.paymentMethod = filters.paymentMethod as PaymentMethod;
  }

  if (expenseTypeValues.includes(filters.type as ExpenseType)) {
    where.type = filters.type as ExpenseType;
  }

  if (expenseStatusValues.includes(filters.status as ExpenseStatus)) {
    where.status = filters.status as ExpenseStatus;
  }

  return where;
}

function FeedbackMessage({ filters }: { filters: ReturnType<typeof normalizeFilters> }) {
  const message =
    (filters.created && "Lancamento criado.") ||
    (filters.updated && "Lancamento atualizado.") ||
    (filters.deleted && "Lancamento excluido.") ||
    (filters.error && "Nao foi possivel concluir a acao.");

  if (!message) {
    return null;
  }

  return (
    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
      {message}
    </div>
  );
}
