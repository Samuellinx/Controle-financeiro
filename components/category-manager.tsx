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

type CategoryAction = (
  state: CategoryFormState,
  formData: FormData,
) => Promise<CategoryFormState>;

type DeleteAction = (formData: FormData) => Promise<void>;

type CategoryItem = {
  id: string;
  name: string;
  color: string;
  type: ExpenseTypeValue;
  expenseCount: number;
};

type CategoryManagerProps = {
  categories: CategoryItem[];
  createAction: CategoryAction;
  updateAction: CategoryAction;
  deleteAction: DeleteAction;
};

export function CategoryManager({
  categories,
  createAction,
  updateAction,
  deleteAction,
}: CategoryManagerProps) {
  const [state, formAction] = useActionState(createAction, {});

  return (
    <div className="space-y-5">
      <form action={formAction} className="rounded-lg border border-zinc-200 bg-white p-5">
        <h2 className="text-base font-semibold text-zinc-950">Nova categoria</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_160px_180px_auto] md:items-start">
          <div>
            <label htmlFor="name" className="text-sm font-medium text-zinc-800">
              Nome
            </label>
            <input
              id="name"
              name="name"
              type="text"
              placeholder="Ex.: Pet, Viagens, Bonificacao"
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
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
              className="mt-1 h-10 w-full rounded-md border border-zinc-300 bg-white p-1"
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
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            >
              {expenseTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            <FormError errors={state.errors?.type} />
          </div>
          <div className="pt-6">
            <SubmitButton>Criar</SubmitButton>
          </div>
        </div>
        {state.message ? <p className="mt-3 text-sm text-red-700">{state.message}</p> : null}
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
  updateAction: CategoryAction;
  deleteAction: DeleteAction;
}) {
  const [state, formAction] = useActionState(updateAction, {});

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4">
      <form action={formAction} className="grid gap-4 md:grid-cols-[1fr_150px_160px_auto] md:items-start">
        <input type="hidden" name="id" value={category.id} />
        <div>
          <label htmlFor={`name-${category.id}`} className="text-sm font-medium text-zinc-800">
            Nome
          </label>
          <div className="mt-1 flex items-center gap-2">
            <span
              className="size-4 rounded-sm"
              style={{ backgroundColor: category.color }}
              aria-hidden="true"
            />
            <input
              id={`name-${category.id}`}
              name="name"
              type="text"
              defaultValue={category.name}
              className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
          <FormError errors={state.errors?.name} />
          <p className="mt-1 text-xs text-zinc-500">
            {category.expenseCount} lancamento(s) usando esta categoria.
          </p>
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
            className="mt-1 h-10 w-full rounded-md border border-zinc-300 bg-white p-1"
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
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
          >
            {expenseTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
          <FormError errors={state.errors?.type} />
        </div>
        <div className="flex gap-2 pt-6">
          <SubmitButton pendingText="Atualizando...">Atualizar</SubmitButton>
        </div>
      </form>
      {state.message ? <p className="mt-3 text-sm text-red-700">{state.message}</p> : null}
      <form action={deleteAction} className="mt-3">
        <input type="hidden" name="id" value={category.id} />
        <ConfirmSubmitButton message={`Excluir a categoria ${category.name}?`}>
          Excluir
        </ConfirmSubmitButton>
      </form>
    </div>
  );
}
