import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { WalletCards } from "lucide-react";

import { auth, signIn } from "@/auth";
import { SubmitButton } from "@/components/ui/submit-button";

export const metadata: Metadata = {
  title: "Login",
};

type LoginPageProps = {
  searchParams: Promise<{ callbackUrl?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await auth();
  const params = await searchParams;
  const callbackUrl = params.callbackUrl ?? "/dashboard";

  if (session?.user) {
    redirect("/dashboard");
  }

  async function loginWithGoogle() {
    "use server";

    await signIn("google", {
      redirectTo: callbackUrl,
    });
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12">
      <section className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <Link href="/" className="inline-flex items-center gap-2 font-semibold text-zinc-950">
          <span className="flex size-9 items-center justify-center rounded-md bg-emerald-700 text-white">
            <WalletCards size={19} aria-hidden="true" />
          </span>
          Controle Financeiro
        </Link>

        <div className="mt-8">
          <h1 className="text-2xl font-semibold text-zinc-950">Entre na sua conta</h1>
          <p className="mt-2 text-sm leading-6 text-zinc-600">
            Use sua conta Google para acessar seus lancamentos privados.
          </p>
        </div>

        <form action={loginWithGoogle} className="mt-8">
          <SubmitButton className="w-full" pendingText="Redirecionando...">
            Continuar com Google
          </SubmitButton>
        </form>

        <p className="mt-6 text-xs leading-5 text-zinc-500">
          Ao continuar, uma sessao segura sera criada para proteger seus dados financeiros.
        </p>
      </section>
    </main>
  );
}
