"use client";

import { useActionState } from "react";

import { expenseTypes, type ExpenseTypeValue } from "@/lib/constants";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { FormError } from "@/components/ui/form-error";
import { SubmitButton } from "@/components/ui/submit-button";

export type CategoryFormState = {
  message?: string;
  errors?: {
    name?: string[];
    color?: string[];
    type?: string[];
  };
};

export type CategoryFormAction = (
  state: CategoryFormState,
  formData: FormData,
) => Promise<CategoryFormState>;

type CategoryItem = {
  id: string;
  name: string;
  color: string;
  type: ExpenseTypeValue;
  expensesCount: number;
};

type CategoriesManagerProps = {
  categories: CategoryItem[];
  createAction: CategoryFormAction;
  updateAction: CategoryFormAction;
  deleteAction: (formData: FormData) => Promise<void>;
};

export function CategoriesManager({
  categories,
  createAction,
  updateAction,
  deleteAction,
}: CategoriesManagerProps) {
  const [state, formAction] = useActionState(createAction, {});

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,360px)_1fr]">
      <form action={formAction} className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
        <div>
          <h2 className="text-base font-semibold text-zinc-950">Nova categoria</h2>
          <p className="text-sm text-zinc-600">Separe despesas e receitas do seu jeito.</p>
        </div>

        {state.message ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {state.message}
          </div>
        ) : null}

        <div>
          <label htmlFor="name" className="text-sm font-medium text-zinc-800">
            Nome
          </label>
          <input
            id="name"
            name="name"
            required
            maxLength={60}
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
            placeholder="Mercado"
          />
          <FormError errors={state.errors?.name} />
        </div>

        <div>
          <label htmlFor="color" className="text-sm font-medium text-zinc-800">
            Cor
          </label>
          <input
            id="color"
            name="color"
            type="color"
            defaultValue="#059669"
            className="mt-1 h-10 w-full rounded-md border border-zinc-300 bg-white px-2 py-1"
          />
          <FormError errors={state.errors?.color} />
        </div>

        <div>
          <label htmlFor="type" className="text-sm font-medium text-zinc-800">
            Tipo
          </label>
          <select
            id="type"
            name="type"
            defaultValue="EXPENSE"
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          >
            {expenseTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
          <FormError errors={state.errors?.type} />
        </div>

        <SubmitButton pendingText="Criando...">Criar categoria</SubmitButton>
      </form>

      <div className="space-y-3">
        {categories.map((category) => (
          <CategoryRow
            key={category.id}
            category={category}
            updateAction={updateAction}
            deleteAction={deleteAction}
          />
        ))}
      </div>
    </div>
  );
}

function CategoryRow({
  category,
  updateAction,
  deleteAction,
}: {
  category: CategoryItem;
  updateAction: CategoryFormAction;
  deleteAction: (formData: FormData) => Promise<void>;
}) {
  const [state, formAction] = useActionState(updateAction, {});

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4">
      {state.message ? (
        <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.message}
        </div>
      ) : null}

      <form action={formAction} className="grid gap-3 md:grid-cols-[1fr_120px_150px_auto] md:items-end">
        <input type="hidden" name="id" value={category.id} />

        <div>
          <label htmlFor={`name-${category.id}`} className="text-sm font-medium text-zinc-800">
            Nome
          </label>
          <input
            id={`name-${category.id}`}
            name="name"
            required
            maxLength={60}
            defaultValue={category.name}
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          />
          <FormError errors={state.errors?.name} />
        </div>

        <div>
          <label htmlFor={`color-${category.id}`} className="text-sm font-medium text-zinc-800">
            Cor
          </label>
          <input
            id={`color-${category.id}`}
            name="color"
            type="color"
            defaultValue={category.color}
            className="mt-1 h-10 w-full rounded-md border border-zinc-300 bg-white px-2 py-1"
          />
          <FormError errors={state.errors?.color} />
        </div>

        <div>
          <label htmlFor={`type-${category.id}`} className="text-sm font-medium text-zinc-800">
            Tipo
          </label>
          <select
            id={`type-${category.id}`}
            name="type"
            defaultValue={category.type}
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          >
            {expenseTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
          <FormError errors={state.errors?.type} />
        </div>

        <div className="flex gap-2 md:justify-end">
          <SubmitButton variant="secondary" pendingText="Salvando...">
            Salvar
          </SubmitButton>
        </div>
      </form>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3 text-sm text-zinc-600">
        <span>
          <span
            className="mr-2 inline-block size-3 rounded-sm align-middle"
            style={{ background: category.color }}
          />
          {category.expensesCount} lancamento{category.expensesCount === 1 ? "" : "s"}
        </span>
        <form action={deleteAction}>
          <input type="hidden" name="id" value={category.id} />
          <ConfirmSubmitButton message={`Excluir a categoria ${category.name}?`}>
            Excluir
          </ConfirmSubmitButton>
        </form>
      </div>
    </div>
  );
}
