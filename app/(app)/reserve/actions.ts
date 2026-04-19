"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { ReserveEntryFormState } from "@/components/reserve-entry-form";
import { parseCurrencyInput, parseDateInput } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

const reserveEntrySchema = z.object({
  date: z.string().min(1, "Informe a data."),
  title: z
    .string()
    .trim()
    .min(2, "Informe um titulo com pelo menos 2 caracteres.")
    .max(120, "Use ate 120 caracteres."),
  amount: z
    .number()
    .positive("Informe um valor maior que zero.")
    .max(999999999.99, "O valor informado e muito alto."),
  person: z.string().trim().max(80, "Use ate 80 caracteres.").optional(),
  installment: z.string().trim().max(120, "Use ate 120 caracteres.").optional(),
  notes: z.string().trim().max(1000, "Use ate 1000 caracteres.").optional(),
});

function readReserveEntryForm(formData: FormData) {
  return {
    date: String(formData.get("date") ?? ""),
    title: String(formData.get("title") ?? ""),
    amount: parseCurrencyInput(formData.get("amount")),
    person: String(formData.get("person") ?? ""),
    installment: String(formData.get("installment") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  };
}

function revalidateFinancialPages() {
  revalidatePath("/reserve");
  revalidatePath("/dashboard");
  revalidatePath("/monthly");
  revalidatePath("/expenses");
}

export async function createReserveEntry(
  _state: ReserveEntryFormState,
  formData: FormData,
): Promise<ReserveEntryFormState> {
  const userId = await requireUserId();
  const parsed = reserveEntrySchema.safeParse(readReserveEntryForm(formData));

  if (!parsed.success) {
    return {
      errors: parsed.error.flatten().fieldErrors,
      message: "Revise os campos destacados.",
    };
  }

  const date = parseDateInput(parsed.data.date);

  if (Number.isNaN(date.getTime())) {
    return {
      errors: {
        date: ["Informe uma data valida."],
      },
      message: "Revise os campos destacados.",
    };
  }

  await prisma.reserveEntry.create({
    data: {
      userId,
      title: parsed.data.title,
      amount: parsed.data.amount.toFixed(2),
      date,
      person: parsed.data.person || null,
      installment: parsed.data.installment || null,
      notes: parsed.data.notes || null,
    },
  });

  revalidateFinancialPages();
  redirect("/reserve?created=1");
}

export async function deleteReserveEntry(formData: FormData) {
  const userId = await requireUserId();
  const id = String(formData.get("id") ?? "");

  if (!id) {
    redirect("/reserve");
  }

  await prisma.reserveEntry.deleteMany({
    where: {
      id,
      userId,
    },
  });

  revalidateFinancialPages();
  redirect("/reserve?deleted=1");
}
