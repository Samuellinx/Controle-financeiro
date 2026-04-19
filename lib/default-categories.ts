import { prisma } from "@/lib/prisma";
import type { ExpenseTypeValue } from "@/lib/constants";

const defaultCategories: Array<{
  name: string;
  color: string;
  type: ExpenseTypeValue;
}> = [
  { name: "Alimentacao", color: "#059669", type: "EXPENSE" },
  { name: "Moradia", color: "#2563eb", type: "EXPENSE" },
  { name: "Transporte", color: "#7c3aed", type: "EXPENSE" },
  { name: "Saude", color: "#dc2626", type: "EXPENSE" },
  { name: "Lazer", color: "#ea580c", type: "EXPENSE" },
  { name: "Assinaturas", color: "#0891b2", type: "EXPENSE" },
  { name: "Salario", color: "#16a34a", type: "INCOME" },
  { name: "Freelance", color: "#0d9488", type: "INCOME" },
  { name: "Rendimentos", color: "#ca8a04", type: "INCOME" },
];

export async function createDefaultCategories(userId: string) {
  await prisma.category.createMany({
    data: defaultCategories.map((category) => ({
      ...category,
      userId,
    })),
    skipDuplicates: true,
  });
}
