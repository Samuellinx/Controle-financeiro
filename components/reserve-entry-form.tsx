"use client";

import { useActionState } from "react";

import { FormError } from "@/components/ui/form-error";
import { SubmitButton } from "@/components/ui/submit-button";

export type ReserveEntryFormState = {
  message?: string;
  errors?: {
    date?: string[];
    title?: string[];
    amount?: string[];
    person?: string[];
    installment?: string[];
    notes?: string[];
  };
};

type ReserveEntryFormProps = {
  action: (
    state: ReserveEntryFormState,
    formData: FormData,
  ) => Promise<ReserveEntryFormState>;
  defaultDate: string;
};

export function ReserveEntryForm({ action, defaultDate }: ReserveEntryFormProps) {
  const [state, formAction] = useActionState(action, {});

  return (
    <form action={formAction} className="rounded-lg border border-zinc-200 bg-white p-5">
      <div>
        <h2 className="text-base font-semibold text-zinc-950">Novo valor de reserva</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Registre valores guardados sem misturar com gastos, receitas ou saldo mensal.
        </p>
      </div>

      {state.message ? (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.message}
        </div>
      ) : null}

      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div>
          <label htmlFor="date" className="text-sm font-medium text-zinc-800">
            Data
          </label>
          <input
            id="date"
            name="date"
            type="date"
            required
            defaultValue={defaultDate}
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          />
          <FormError errors={state.errors?.date} />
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
            placeholder="Reserva do mes"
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
            placeholder="600,00"
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          />
          <FormError errors={state.errors?.amount} />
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
            Classificacao
          </label>
          <input
            id="installment"
            name="installment"
            type="text"
            maxLength={120}
            placeholder="Reserva mensal, caixinha, objetivo"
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
            placeholder="Detalhes da reserva"
            className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          />
          <FormError errors={state.errors?.notes} />
        </div>
      </div>

      <div className="mt-5 flex justify-end">
        <SubmitButton pendingText="Salvando...">Adicionar reserva</SubmitButton>
      </div>
    </form>
  );
}
