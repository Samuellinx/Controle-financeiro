"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { ExpenseFormState } from "@/components/expense-form";
import {
  expenseStatusValues,
  expenseTypeValues,
  paymentMethodValues,
} from "@/lib/constants";
import { parseCurrencyInput, parseDateInput } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { isReserveName, isReserveTitle } from "@/lib/reserve";
import { requireUserId } from "@/lib/session";

const expenseSchema = z.object({
  id: z.string().optional(),
  title: z
    .string()
    .trim()
    .min(2, "Informe um titulo com pelo menos 2 caracteres.")
    .max(120, "Use ate 120 caracteres."),
  amount: z
    .number()
    .positive("Informe um valor maior que zero.")
    .max(999999999.99, "O valor informado e muito alto."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe uma data valida."),
  categoryId: z.string().min(1, "Selecione uma categoria."),
  person: z.string().trim().max(80, "Use ate 80 caracteres.").optional(),
  installment: z.string().trim().max(120, "Use ate 120 caracteres.").optional(),
  notes: z.string().trim().max(1000, "Use ate 1000 caracteres.").optional(),
  paymentMethod: z.enum(paymentMethodValues),
  type: z.enum(expenseTypeValues),
  status: z.enum(expenseStatusValues),
});

function readExpenseForm(formData: FormData) {
  return {
    id: String(formData.get("id") ?? "") || undefined,
    title: String(formData.get("title") ?? ""),
    amount: parseCurrencyInput(formData.get("amount")),
    date: String(formData.get("date") ?? ""),
    categoryId: String(formData.get("categoryId") ?? ""),
    person: String(formData.get("person") ?? ""),
    installment: String(formData.get("installment") ?? ""),
    notes: String(formData.get("notes") ?? ""),
    paymentMethod: String(formData.get("paymentMethod") ?? ""),
    type: String(formData.get("type") ?? ""),
    status: String(formData.get("status") ?? ""),
  };
}

async function validateCategory(userId: string, categoryId: string, type: string) {
  const category = await prisma.category.findFirst({
    where: {
      id: categoryId,
      userId,
    },
    select: {
      id: true,
      name: true,
      type: true,
    },
  });

  if (!category) {
    return "Categoria invalida para este usuario.";
  }

  if (category.type !== type) {
    return "A categoria selecionada nao corresponde ao tipo do lancamento.";
  }

  if (isReserveName(category.name)) {
    return "Use a aba Reserva para valores guardados.";
  }

  return null;
}

export async function createExpense(
  _state: ExpenseFormState,
  formData: FormData,
): Promise<ExpenseFormState> {
  const userId = await requireUserId();
  const parsed = expenseSchema.safeParse(readExpenseForm(formData));

  if (!parsed.success) {
    return {
      errors: parsed.error.flatten().fieldErrors,
      message: "Revise os campos destacados.",
    };
  }

  if (isReserveTitle(parsed.data.title)) {
    return {
      errors: {
        title: ["Use a aba Reserva para valores guardados."],
      },
      message: "Revise os campos destacados.",
    };
  }

  const categoryError = await validateCategory(
    userId,
    parsed.data.categoryId,
    parsed.data.type,
  );

  if (categoryError) {
    return {
      errors: {
        categoryId: [categoryError],
      },
      message: "Revise os campos destacados.",
    };
  }

  await prisma.expense.create({
    data: {
      userId,
      title: parsed.data.title,
      amount: parsed.data.amount.toFixed(2),
      date: parseDateInput(parsed.data.date),
      categoryId: parsed.data.categoryId,
      person: parsed.data.person || null,
      installment: parsed.data.installment || null,
      notes: parsed.data.notes || null,
      paymentMethod: parsed.data.paymentMethod,
      type: parsed.data.type,
      status: parsed.data.status,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/monthly");
  revalidatePath("/expenses");
  revalidatePath("/reserve");
  redirect("/expenses?created=1");
}

export async function updateExpense(
  _state: ExpenseFormState,
  formData: FormData,
): Promise<ExpenseFormState> {
  const userId = await requireUserId();
  const parsed = expenseSchema.safeParse(readExpenseForm(formData));

  if (!parsed.success) {
    return {
      errors: parsed.error.flatten().fieldErrors,
      message: "Revise os campos destacados.",
    };
  }

  if (!parsed.data.id) {
    return { message: "Lancamento nao encontrado." };
  }

  if (isReserveTitle(parsed.data.title)) {
    return {
      errors: {
        title: ["Use a aba Reserva para valores guardados."],
      },
      message: "Revise os campos destacados.",
    };
  }

  const expense = await prisma.expense.findFirst({
    where: {
      id: parsed.data.id,
      userId,
    },
    select: {
      id: true,
    },
  });

  if (!expense) {
    return { message: "Lancamento nao encontrado." };
  }

  const categoryError = await validateCategory(
    userId,
    parsed.data.categoryId,
    parsed.data.type,
  );

  if (categoryError) {
    return {
      errors: {
        categoryId: [categoryError],
      },
      message: "Revise os campos destacados.",
    };
  }

  await prisma.expense.update({
    where: {
      id: parsed.data.id,
    },
    data: {
      title: parsed.data.title,
      amount: parsed.data.amount.toFixed(2),
      date: parseDateInput(parsed.data.date),
      categoryId: parsed.data.categoryId,
      person: parsed.data.person || null,
      installment: parsed.data.installment || null,
      notes: parsed.data.notes || null,
      paymentMethod: parsed.data.paymentMethod,
      type: parsed.data.type,
      status: parsed.data.status,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/monthly");
  revalidatePath("/expenses");
  revalidatePath("/reserve");
  redirect("/expenses?updated=1");
}

export async function deleteExpense(formData: FormData) {
  const userId = await requireUserId();
  const id = String(formData.get("id") ?? "");

  if (!id) {
    redirect("/expenses");
  }

  await prisma.expense.deleteMany({
    where: {
      id,
      userId,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/monthly");
  revalidatePath("/expenses");
  revalidatePath("/reserve");
  redirect("/expenses?deleted=1");
}
