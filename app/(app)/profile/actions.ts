"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { ProfileFormState } from "@/components/profile-form";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe um nome com pelo menos 2 caracteres.")
    .max(80, "Use ate 80 caracteres."),
});

export async function updateProfile(
  _state: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const userId = await requireUserId();
  const parsed = profileSchema.safeParse({
    name: String(formData.get("name") ?? ""),
  });

  if (!parsed.success) {
    return {
      errors: parsed.error.flatten().fieldErrors,
      message: "Revise os campos destacados.",
    };
  }

  await prisma.user.update({
    where: {
      id: userId,
    },
    data: {
      name: parsed.data.name,
    },
  });

  revalidatePath("/profile");
  revalidatePath("/dashboard");

  return {
    success: "Perfil atualizado.",
  };
}
