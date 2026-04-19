export const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export const shortDateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

export const monthFormatter = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
});

export function formatCurrency(value: number) {
  return currencyFormatter.format(value);
}

export function formatDate(value: Date) {
  return shortDateFormatter.format(value);
}

export function formatDateInput(value: Date) {
  return value.toISOString().slice(0, 10);
}

export function parseCurrencyInput(value: FormDataEntryValue | null) {
  const raw = String(value ?? "").trim();
  const cleaned = raw.replace(/[R$\s]/g, "");
  const normalized = cleaned.includes(",")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;
  const amount = Number(normalized);

  if (!Number.isFinite(amount)) {
    return Number.NaN;
  }

  return Math.round(amount * 100) / 100;
}

export function parseDateInput(value: string) {
  return new Date(`${value}T12:00:00.000Z`);
}

export function getMonthRange(reference = new Date()) {
  const start = new Date(Date.UTC(reference.getFullYear(), reference.getMonth(), 1, 0, 0, 0));
  const end = new Date(Date.UTC(reference.getFullYear(), reference.getMonth() + 1, 1, 0, 0, 0));

  return { start, end };
}

export function getWeekRange(reference = new Date()) {
  const day = reference.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(Date.UTC(reference.getFullYear(), reference.getMonth(), reference.getDate() + diffToMonday, 0, 0, 0));
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 7);

  return { start, end };
}

export function getDateFilterRange(from?: string, to?: string) {
  const range: { gte?: Date; lt?: Date } = {};

  if (from) {
    range.gte = new Date(`${from}T00:00:00.000Z`);
  }

  if (to) {
    const end = new Date(`${to}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + 1);
    range.lt = end;
  }

  return range;
}
