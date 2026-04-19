import { redirect } from "next/navigation";

import { auth } from "@/auth";

export async function requireUser() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  return {
    userId: session.user.id,
    session,
  };
}

export async function requireUserId() {
  const { userId } = await requireUser();
  return userId;
}
