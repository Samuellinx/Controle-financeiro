"use client";

import { useActionState } from "react";
import Link from "next/link";

import {
  expenseStatuses,
  expenseTypes,
  paymentMethods,
  type ExpenseStatusValue,
  type ExpenseTypeValue,
  type PaymentMethodValue,
} from "@/lib/constants";
import { FormError } from "@/components/ui/form-error";
import { SubmitButton } from "@/components/ui/submit-button";

export type ExpenseFormState = {
  message?: string;
  errors?: {
    title?: string[];
    amount?: string[];
    date?: string[];
    categoryId?: string[];
    notes?: string[];
    paymentMethod?: string[];
    type?: string[];
    status?: string[];
    person?: string[];
    installment?: string[];
  };
};

export type ExpenseFormAction = (
  state: ExpenseFormState,
  formData: FormData,
) => Promise<ExpenseFormState>;

type CategoryOption = {
  id: string;
  name: string;
  type: ExpenseTypeValue;
};

type ExpenseFormValues = {
  id?: string;
  title?: string;
  amount?: string;
  date?: string;
  categoryId?: string | null;
  notes?: string | null;
  paymentMethod?: PaymentMethodValue;
  type?: ExpenseTypeValue;
  status?: ExpenseStatusValue;
  person?: string | null;
  installment?: string | null;
};

type ExpenseFormProps = {
  action: ExpenseFormAction;
  categories: CategoryOption[];
  initialValues?: ExpenseFormValues;
  submitLabel: string;
};

export function ExpenseForm({
  action,
  categories,
  initialValues,
  submitLabel,
}: ExpenseFormProps) {
  const [state, formAction] = useActionState(action, {});
  const hasCategories = categories.length > 0;

  return (
    <form action={formAction} className="space-y-5 rounded-lg border border-zinc-200 bg-white p-5">
      {initialValues?.id ? <input type="hidden" name="id" value={initialValues.id} /> : null}

      {state.message ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.message}
        </div>
      ) : null}

      <div className="grid gap-5 md:grid-cols-2">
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
            defaultValue={initialValues?.title ?? ""}
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
            placeholder="Mercado, aluguel, salario"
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
            defaultValue={initialValues?.amount ?? ""}
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
            placeholder="149,90"
          />
          <FormError errors={state.errors?.amount} />
        </div>

        <div>
          <label htmlFor="date" className="text-sm font-medium text-zinc-800">
            Data
          </label>
          <input
            id="date"
            name="date"
            type="date"
            required
            defaultValue={initialValues?.date ?? new Date().toISOString().slice(0, 10)}
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          />
          <FormError errors={state.errors?.date} />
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
            defaultValue={initialValues?.categoryId ?? ""}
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
          {!hasCategories ? (
            <p className="mt-1 text-sm text-zinc-600">
              Crie uma categoria antes de cadastrar gastos.
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="paymentMethod" className="text-sm font-medium text-zinc-800">
            Forma de pagamento
          </label>
          <select
            id="paymentMethod"
            name="paymentMethod"
            required
            defaultValue={initialValues?.paymentMethod ?? "PIX"}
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
          <label htmlFor="type" className="text-sm font-medium text-zinc-800">
            Tipo
          </label>
          <select
            id="type"
            name="type"
            required
            defaultValue={initialValues?.type ?? "EXPENSE"}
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
          <label htmlFor="status" className="text-sm font-medium text-zinc-800">
            Status
          </label>
          <select
            id="status"
            name="status"
            required
            defaultValue={initialValues?.status ?? "PAID"}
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
            defaultValue={initialValues?.person ?? ""}
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
            placeholder="Samuel, Maria ou Ambos"
          />
          <FormError errors={state.errors?.person} />
        </div>

        <div>
          <label htmlFor="installment" className="text-sm font-medium text-zinc-800">
            Parcela ou classificacao
          </label>
          <input
            id="installment"
            name="installment"
            type="text"
            maxLength={120}
            defaultValue={initialValues?.installment ?? ""}
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
            placeholder="10/36, gasto fixo, flutuante"
          />
          <FormError errors={state.errors?.installment} />
        </div>
      </div>

      <div>
        <label htmlFor="notes" className="text-sm font-medium text-zinc-800">
          Observacoes
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={4}
          maxLength={1000}
          defaultValue={initialValues?.notes ?? ""}
          className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          placeholder="Detalhes importantes sobre este lancamento"
        />
        <FormError errors={state.errors?.notes} />
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href="/expenses"
          className="inline-flex min-h-10 items-center justify-center rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-100"
        >
          Cancelar
        </Link>
        <SubmitButton pendingText="Salvando..." className="sm:min-w-36" disabled={!hasCategories}>
          {submitLabel}
        </SubmitButton>
      </div>
    </form>
  );
}
