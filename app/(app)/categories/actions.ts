"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { ExpenseType } from "@/generated/prisma/client";
import type { CategoryFormState } from "@/components/category-manager";
import { expenseTypeValues } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { isReserveName } from "@/lib/reserve";
import { requireUserId } from "@/lib/session";

const categorySchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(2, "Informe um nome com pelo menos 2 caracteres.")
    .max(60, "Use ate 60 caracteres."),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Informe uma cor valida."),
  type: z.enum(expenseTypeValues),
});

function readCategoryForm(formData: FormData) {
  return {
    id: String(formData.get("id") ?? "") || undefined,
    name: String(formData.get("name") ?? ""),
    color: String(formData.get("color") ?? "#059669"),
    type: String(formData.get("type") ?? "EXPENSE"),
  };
}

async function hasDuplicateCategory(
  userId: string,
  name: string,
  type: ExpenseType,
  exceptId?: string,
) {
  const duplicate = await prisma.category.findFirst({
    where: {
      userId,
      name,
      type,
      ...(exceptId
        ? {
            NOT: {
              id: exceptId,
            },
          }
        : {}),
    },
    select: {
      id: true,
    },
  });

  return Boolean(duplicate);
}

export async function createCategory(
  _state: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  const userId = await requireUserId();
  const parsed = categorySchema.safeParse(readCategoryForm(formData));

  if (!parsed.success) {
    return {
      errors: parsed.error.flatten().fieldErrors,
      message: "Revise os campos destacados.",
    };
  }

  if (isReserveName(parsed.data.name)) {
    return {
      errors: {
        name: ["Use a aba Reserva para valores guardados."],
      },
      message: "Revise os campos destacados.",
    };
  }

  const duplicate = await hasDuplicateCategory(
    userId,
    parsed.data.name,
    parsed.data.type,
  );

  if (duplicate) {
    return {
      errors: {
        name: ["Ja existe uma categoria com este nome e tipo."],
      },
      message: "Revise os campos destacados.",
    };
  }

  await prisma.category.create({
    data: {
      userId,
      name: parsed.data.name,
      color: parsed.data.color,
      type: parsed.data.type,
    },
  });

  revalidatePath("/categories");
  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  revalidatePath("/reserve");
  redirect("/categories?created=1");
}

export async function updateCategory(
  _state: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  const userId = await requireUserId();
  const parsed = categorySchema.safeParse(readCategoryForm(formData));

  if (!parsed.success) {
    return {
      errors: parsed.error.flatten().fieldErrors,
      message: "Revise os campos destacados.",
    };
  }

  if (!parsed.data.id) {
    return { message: "Categoria nao encontrada." };
  }

  if (isReserveName(parsed.data.name)) {
    return {
      errors: {
        name: ["Use a aba Reserva para valores guardados."],
      },
      message: "Revise os campos destacados.",
    };
  }

  const category = await prisma.category.findFirst({
    where: {
      id: parsed.data.id,
      userId,
    },
    select: {
      id: true,
    },
  });

  if (!category) {
    return { message: "Categoria nao encontrada." };
  }

  const duplicate = await hasDuplicateCategory(
    userId,
    parsed.data.name,
    parsed.data.type,
    parsed.data.id,
  );

  if (duplicate) {
    return {
      errors: {
        name: ["Ja existe uma categoria com este nome e tipo."],
      },
      message: "Revise os campos destacados.",
    };
  }

  await prisma.category.update({
    where: {
      id: parsed.data.id,
    },
    data: {
      name: parsed.data.name,
      color: parsed.data.color,
      type: parsed.data.type,
    },
  });

  revalidatePath("/categories");
  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  revalidatePath("/reserve");
  redirect("/categories?updated=1");
}

export async function deleteCategory(formData: FormData) {
  const userId = await requireUserId();
  const id = String(formData.get("id") ?? "");

  if (!id) {
    redirect("/categories");
  }

  await prisma.category.deleteMany({
    where: {
      id,
      userId,
    },
  });

  revalidatePath("/categories");
  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  revalidatePath("/reserve");
  redirect("/categories?deleted=1");
}
