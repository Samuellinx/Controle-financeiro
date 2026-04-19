"use client";

import { useActionState } from "react";

import { FormError } from "@/components/ui/form-error";
import { SubmitButton } from "@/components/ui/submit-button";

export type ProfileFormState = {
  message?: string;
  success?: string;
  errors?: {
    name?: string[];
  };
};

export type ProfileFormAction = (
  state: ProfileFormState,
  formData: FormData,
) => Promise<ProfileFormState>;

type ProfileFormProps = {
  action: ProfileFormAction;
  name?: string | null;
};

export function ProfileForm({ action, name }: ProfileFormProps) {
  const [state, formAction] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5">
      <div>
        <h2 className="text-base font-semibold text-zinc-950">Dados do perfil</h2>
        <p className="text-sm text-zinc-600">Atualize o nome exibido no aplicativo.</p>
      </div>

      {state.message ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.message}
        </div>
      ) : null}

      {state.success ? (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {state.success}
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
          maxLength={80}
          defaultValue={name ?? ""}
          className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-emerald-100"
          placeholder="Seu nome"
        />
        <FormError errors={state.errors?.name} />
      </div>

      <SubmitButton pendingText="Atualizando...">Atualizar perfil</SubmitButton>
    </form>
  );
}
