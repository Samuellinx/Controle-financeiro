import Image from "next/image";
import Link from "next/link";
import type { Session } from "next-auth";
import {
  BarChart3,
  CalendarDays,
  FolderOpen,
  HeartHandshake,
  LayoutDashboard,
  PiggyBank,
  ReceiptText,
  User,
} from "lucide-react";

import { signOut } from "@/auth";
import { NavLink } from "@/components/nav-link";
import { SubmitButton } from "@/components/ui/submit-button";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/monthly", label: "Mensal", icon: CalendarDays },
  { href: "/reserve", label: "Reserva", icon: PiggyBank },
  { href: "/expenses", label: "Gastos", icon: ReceiptText },
  { href: "/categories", label: "Categorias", icon: FolderOpen },
  { href: "/wedding", label: "Casamento", icon: HeartHandshake },
  { href: "/profile", label: "Perfil", icon: User },
];

type AppShellProps = {
  session: Session;
  children: React.ReactNode;
};

export function AppShell({ session, children }: AppShellProps) {
  async function logout() {
    "use server";

    await signOut({ redirectTo: "/" });
  }

  return (
    <div className="min-h-screen bg-zinc-50">
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-md bg-emerald-700 text-white">
              <BarChart3 size={19} aria-hidden="true" />
            </span>
            <span className="font-semibold text-zinc-950">Controle Financeiro</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.href} href={item.href}>
                  <span className="inline-flex items-center gap-2">
                    <Icon size={16} aria-hidden="true" />
                    {item.label}
                  </span>
                </NavLink>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {session.user.image ? (
              <Image
                src={session.user.image}
                alt={session.user.name ?? "Usuario"}
                width={34}
                height={34}
                className="rounded-md"
              />
            ) : (
              <div className="flex size-9 items-center justify-center rounded-md bg-zinc-200 text-sm font-semibold text-zinc-700">
                {session.user.name?.charAt(0) ?? "U"}
              </div>
            )}
            <form action={logout}>
              <SubmitButton variant="secondary" pendingText="Saindo...">
                Sair
              </SubmitButton>
            </form>
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto border-t border-zinc-100 px-4 py-2 md:hidden">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.href} href={item.href}>
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <Icon size={16} aria-hidden="true" />
                  {item.label}
                </span>
              </NavLink>
            );
          })}
          <form action={logout} className="ml-auto">
            <SubmitButton variant="secondary" pendingText="Saindo...">
              Sair
            </SubmitButton>
          </form>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
