export const expenseTypes = [
  { value: "EXPENSE", label: "Despesa" },
  { value: "INCOME", label: "Receita" },
] as const;

export const paymentMethods = [
  { value: "CREDIT_CARD", label: "Cartao de credito" },
  { value: "DEBIT_CARD", label: "Cartao de debito" },
  { value: "PIX", label: "Pix" },
  { value: "CASH", label: "Dinheiro" },
  { value: "BANK_TRANSFER", label: "Transferencia" },
  { value: "BANK_SLIP", label: "Boleto" },
  { value: "OTHER", label: "Outro" },
] as const;

export const expenseStatuses = [
  { value: "PAID", label: "Pago" },
  { value: "PENDING", label: "Pendente" },
  { value: "CANCELLED", label: "Cancelado" },
] as const;

export const expenseTypeValues = expenseTypes.map((item) => item.value) as [
  "EXPENSE",
  "INCOME",
];

export const paymentMethodValues = paymentMethods.map((item) => item.value) as [
  "CREDIT_CARD",
  "DEBIT_CARD",
  "PIX",
  "CASH",
  "BANK_TRANSFER",
  "BANK_SLIP",
  "OTHER",
];

export const expenseStatusValues = expenseStatuses.map((item) => item.value) as [
  "PAID",
  "PENDING",
  "CANCELLED",
];

export type ExpenseTypeValue = (typeof expenseTypeValues)[number];
export type PaymentMethodValue = (typeof paymentMethodValues)[number];
export type ExpenseStatusValue = (typeof expenseStatusValues)[number];

export function getExpenseTypeLabel(value: string) {
  return expenseTypes.find((item) => item.value === value)?.label ?? value;
}

export function getPaymentMethodLabel(value: string) {
  return paymentMethods.find((item) => item.value === value)?.label ?? value;
}

export function getExpenseStatusLabel(value: string) {
  return expenseStatuses.find((item) => item.value === value)?.label ?? value;
}
