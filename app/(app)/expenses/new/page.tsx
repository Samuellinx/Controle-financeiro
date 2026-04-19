import type { Metadata } from "next";

import { createExpense } from "@/app/(app)/expenses/actions";
import { ExpenseForm } from "@/components/expense-form";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateInput } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { excludeReserveCategories } from "@/lib/reserve";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = {
  title: "Novo gasto",
};

export default async function NewExpensePage() {
  const userId = await requireUserId();
  const categories = excludeReserveCategories(await prisma.category.findMany({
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
  }));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-zinc-950">Novo gasto</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Cadastre despesas e receitas com categoria, status e observacoes.
        </p>
      </div>

      {categories.length ? (
        <ExpenseForm
          action={createExpense}
          categories={categories}
          submitLabel="Salvar lancamento"
          initialValues={{
            date: formatDateInput(new Date()),
            paymentMethod: "PIX",
            type: "EXPENSE",
            status: "PAID",
          }}
        />
      ) : (
        <EmptyState
          title="Crie uma categoria primeiro"
          description="Cada lancamento precisa de uma categoria para manter seus graficos organizados."
          actionHref="/categories"
          actionLabel="Criar categoria"
        />
      )}
    </div>
  );
}
