"use client";

import { useActionState } from "react";

import {
  expenseStatuses,
  expenseTypes,
  paymentMethods,
  type ExpenseTypeValue,
} from "@/lib/constants";
import { FormError } from "@/components/ui/form-error";
import { SubmitButton } from "@/components/ui/submit-button";

export type MonthlyEntryFormState = {
  message?: string;
  errors?: {
    month?: string[];
    day?: string[];
    title?: string[];
    amount?: string[];
    categoryId?: string[];
    person?: string[];
    installment?: string[];
    notes?: string[];
    paymentMethod?: string[];
    type?: string[];
    status?: string[];
  };
};

type CategoryOption = {
  id: string;
  name: string;
  type: ExpenseTypeValue;
};

type MonthlyEntryFormProps = {
  action: (
    state: MonthlyEntryFormState,
    formData: FormData,
  ) => Promise<MonthlyEntryFormState>;
  categories: CategoryOption[];
  month: string;
  defaultDay: number;
};

export function MonthlyEntryForm({
  action,
  categories,
  month,
  defaultDay,
}: MonthlyEntryFormProps) {
  const [state, formAction] = useActionState(action, {});
  const hasCategories = categories.length > 0;

  return (
    <form action={formAction} className="rounded-lg border border-zinc-200 bg-white p-5">
      <input type="hidden" name="month" value={month} />

      <div>
        <h2 className="text-base font-semibold text-zinc-950">Novo lancamento do mes</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Cadastre despesas e receitas direto no mes selecionado.
        </p>
      </div>

      {state.message ? (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.message}
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div>
          <label htmlFor="day" className="text-sm font-medium text-zinc-800">
            Dia
          </label>
          <input
            id="day"
            name="day"
            type="number"
            min={1}
            max={31}
            required
            defaultValue={defaultDay}
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          />
          <FormError errors={state.errors?.day} />
        </div>

        <div>
          <label htmlFor="title" className="text-sm font-medium text-zinc-800">
            Titulo
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            maxLength={120}
            placeholder="Internet, gasolina, salario"
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          />
          <FormError errors={state.errors?.title} />
        </div>

        <div>
          <label htmlFor="amount" className="text-sm font-medium text-zinc-800">
            Valor
          </label>
          <input
            id="amount"
            name="amount"
            type="text"
            inputMode="decimal"
            required
            placeholder="149,90"
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          />
          <FormError errors={state.errors?.amount} />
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

        <div>
          <label htmlFor="categoryId" className="text-sm font-medium text-zinc-800">
            Categoria
          </label>
          <select
            id="categoryId"
            name="categoryId"
            required
            disabled={!hasCategories}
            defaultValue=""
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100 disabled:bg-zinc-100"
          >
            <option value="">Selecione</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name} - {category.type === "EXPENSE" ? "Despesa" : "Receita"}
              </option>
            ))}
          </select>
          <FormError errors={state.errors?.categoryId} />
        </div>

        <div>
          <label htmlFor="paymentMethod" className="text-sm font-medium text-zinc-800">
            Pagamento
          </label>
          <select
            id="paymentMethod"
            name="paymentMethod"
            defaultValue="OTHER"
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          >
            {paymentMethods.map((method) => (
              <option key={method.value} value={method.value}>
                {method.label}
              </option>
            ))}
          </select>
          <FormError errors={state.errors?.paymentMethod} />
        </div>

        <div>
          <label htmlFor="status" className="text-sm font-medium text-zinc-800">
            Status
          </label>
          <select
            id="status"
            name="status"
            defaultValue="PAID"
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          >
            {expenseStatuses.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
          <FormError errors={state.errors?.status} />
        </div>

        <div>
          <label htmlFor="person" className="text-sm font-medium text-zinc-800">
            Pessoa
          </label>
          <input
            id="person"
            name="person"
            type="text"
            maxLength={80}
            placeholder="Samuel, Maria ou Ambos"
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          />
          <FormError errors={state.errors?.person} />
        </div>

        <div className="xl:col-span-2">
          <label htmlFor="installment" className="text-sm font-medium text-zinc-800">
            Parcela ou classificacao
          </label>
          <input
            id="installment"
            name="installment"
            type="text"
            maxLength={120}
            placeholder="Gasto fixo, flutuante, 10/36"
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          />
          <FormError errors={state.errors?.installment} />
        </div>

        <div className="xl:col-span-2">
          <label htmlFor="notes" className="text-sm font-medium text-zinc-800">
            Observacoes
          </label>
          <input
            id="notes"
            name="notes"
            type="text"
            maxLength={1000}
            placeholder="Detalhes do lancamento"
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          />
          <FormError errors={state.errors?.notes} />
        </div>
      </div>

      <div className="mt-5 flex justify-end">
        <SubmitButton pendingText="Salvando..." disabled={!hasCategories}>
          Adicionar ao mes
        </SubmitButton>
      </div>
    </form>
  );
}
