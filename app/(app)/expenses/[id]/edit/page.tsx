import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { updateExpense } from "@/app/(app)/expenses/actions";
import { ExpenseForm } from "@/components/expense-form";
import { formatDateInput } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { excludeReserveCategories } from "@/lib/reserve";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = {
  title: "Editar gasto",
};

type EditExpensePageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditExpensePage({ params }: EditExpensePageProps) {
  const userId = await requireUserId();
  const { id } = await params;

  const [expense, categories] = await Promise.all([
    prisma.expense.findFirst({
      where: {
        id,
        userId,
      },
    }),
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
  ]);

  if (!expense) {
    notFound();
  }

  const expenseCategories = excludeReserveCategories(categories);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-zinc-950">Editar gasto</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Atualize os dados do lancamento selecionado.
        </p>
      </div>

      <ExpenseForm
        action={updateExpense}
        categories={expenseCategories}
        submitLabel="Atualizar lancamento"
        initialValues={{
          id: expense.id,
          title: expense.title,
          amount: Number(expense.amount).toFixed(2).replace(".", ","),
          date: formatDateInput(expense.date),
          categoryId: expense.categoryId ?? "",
          paymentMethod: expense.paymentMethod,
          type: expense.type,
          status: expense.status,
          person: expense.person ?? "",
          installment: expense.installment ?? "",
          notes: expense.notes ?? "",
        }}
      />
    </div>
  );
}
