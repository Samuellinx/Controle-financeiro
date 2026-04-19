import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/session";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { session } = await requireUser();

  return <AppShell session={session}>{children}</AppShell>;
}
