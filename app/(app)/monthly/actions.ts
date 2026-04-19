"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { MonthlyEntryFormState } from "@/components/monthly-entry-form";
import {
  expenseStatusValues,
  expenseTypeValues,
  paymentMethodValues,
} from "@/lib/constants";
import { parseCurrencyInput } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { isReserveName, isReserveTitle } from "@/lib/reserve";
import { requireUserId } from "@/lib/session";

const monthlyEntrySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, "Informe um mes valido."),
  day: z
    .number()
    .int("Informe um dia valido.")
    .min(1, "Informe um dia valido.")
    .max(31, "Informe um dia valido."),
  title: z
    .string()
    .trim()
    .min(2, "Informe um titulo com pelo menos 2 caracteres.")
    .max(120, "Use ate 120 caracteres."),
  amount: z
    .number()
    .positive("Informe um valor maior que zero.")
    .max(999999999.99, "O valor informado e muito alto."),
  categoryId: z.string().min(1, "Selecione uma categoria."),
  person: z.string().trim().max(80, "Use ate 80 caracteres.").optional(),
  installment: z.string().trim().max(120, "Use ate 120 caracteres.").optional(),
  notes: z.string().trim().max(1000, "Use ate 1000 caracteres.").optional(),
  paymentMethod: z.enum(paymentMethodValues),
  type: z.enum(expenseTypeValues),
  status: z.enum(expenseStatusValues),
});

function readMonthlyEntryForm(formData: FormData) {
  return {
    month: String(formData.get("month") ?? ""),
    day: Number(formData.get("day") ?? ""),
    title: String(formData.get("title") ?? ""),
    amount: parseCurrencyInput(formData.get("amount")),
    categoryId: String(formData.get("categoryId") ?? ""),
    person: String(formData.get("person") ?? ""),
    installment: String(formData.get("installment") ?? ""),
    notes: String(formData.get("notes") ?? ""),
    paymentMethod: String(formData.get("paymentMethod") ?? ""),
    type: String(formData.get("type") ?? ""),
    status: String(formData.get("status") ?? ""),
  };
}

function dateFromMonthDay(month: string, day: number) {
  const [year, monthNumber] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();

  if (day > daysInMonth) {
    return null;
  }

  return new Date(Date.UTC(year, monthNumber - 1, day, 12, 0, 0));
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

export async function createMonthlyEntry(
  _state: MonthlyEntryFormState,
  formData: FormData,
): Promise<MonthlyEntryFormState> {
  const userId = await requireUserId();
  const parsed = monthlyEntrySchema.safeParse(readMonthlyEntryForm(formData));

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

  const date = dateFromMonthDay(parsed.data.month, parsed.data.day);

  if (!date) {
    return {
      errors: {
        day: ["O dia informado nao existe no mes selecionado."],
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
      date,
      categoryId: parsed.data.categoryId,
      person: parsed.data.person || null,
      installment: parsed.data.installment || null,
      notes: parsed.data.notes || null,
      paymentMethod: parsed.data.paymentMethod,
      type: parsed.data.type,
      status: parsed.data.status,
    },
  });

  revalidatePath("/monthly");
  revalidatePath("/dashboard");
  revalidatePath("/expenses");
  revalidatePath("/reserve");
  redirect(`/monthly?month=${parsed.data.month}&created=1`);
}

export async function deleteMonthlyEntry(formData: FormData) {
  const userId = await requireUserId();
  const id = String(formData.get("id") ?? "");
  const month = String(formData.get("month") ?? "");

  if (!id) {
    redirect(month ? `/monthly?month=${month}` : "/monthly");
  }

  await prisma.expense.deleteMany({
    where: {
      id,
      userId,
    },
  });

  revalidatePath("/monthly");
  revalidatePath("/dashboard");
  revalidatePath("/expenses");
  revalidatePath("/reserve");
  redirect(month ? `/monthly?month=${month}&deleted=1` : "/monthly?deleted=1");
}
