import type { Metadata } from "next";

import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "@/app/(app)/categories/actions";
import { CategoryManager } from "@/components/category-manager";
import { EmptyState } from "@/components/ui/empty-state";
import type { ExpenseTypeValue } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { excludeReserveCategories } from "@/lib/reserve";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = {
  title: "Categorias",
};

type CategoriesPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function CategoriesPage({ searchParams }: CategoriesPageProps) {
  const userId = await requireUserId();
  const params = await searchParams;
  const categories = await prisma.category.findMany({
    where: {
      userId,
    },
    include: {
      _count: {
        select: {
          expenses: true,
        },
      },
    },
    orderBy: [
      {
        type: "asc",
      },
      {
        name: "asc",
      },
    ],
  });

  const visibleCategories = excludeReserveCategories(categories);
  const mappedCategories = visibleCategories.map((category) => ({
    id: category.id,
    name: category.name,
    color: category.color,
    type: category.type as ExpenseTypeValue,
    expenseCount: category._count.expenses,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-zinc-950">Categorias</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Personalize categorias de despesas e receitas usadas nos filtros e graficos.
        </p>
      </div>

      <FeedbackMessage params={params} />

      <CategoryManager
        categories={mappedCategories}
        createAction={createCategory}
        updateAction={updateCategory}
        deleteAction={deleteCategory}
      />

      {!visibleCategories.length ? (
        <EmptyState
          title="Nenhuma categoria cadastrada"
          description="Categorias padrao sao criadas no primeiro login. Se preferir, crie manualmente suas categorias de despesas e receitas."
        />
      ) : null}
    </div>
  );
}

function getSingleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value ?? "";
}

function FeedbackMessage({
  params,
}: {
  params: Record<string, string | string[] | undefined>;
}) {
  const created = getSingleParam(params.created);
  const updated = getSingleParam(params.updated);
  const deleted = getSingleParam(params.deleted);
  const error = getSingleParam(params.error);
  const message =
    (created && "Categoria criada.") ||
    (updated && "Categoria atualizada.") ||
    (deleted && "Categoria excluida.") ||
    (error && "Nao foi possivel concluir a acao.");

  if (!message) {
    return null;
  }

  return (
    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
      {message}
    </div>
  );
}
