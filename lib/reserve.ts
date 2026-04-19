export function isReserveName(value?: string | null) {
  return value?.trim().toLowerCase() === "reserva";
}

export function isReserveTitle(value?: string | null) {
  return value?.trim().toLowerCase().startsWith("reserva") ?? false;
}

export function isReserveEntry(entry: {
  title: string;
  category?: { name: string | null } | null;
}) {
  return isReserveName(entry.category?.name) || isReserveTitle(entry.title);
}

export function excludeReserveCategories<T extends { name: string }>(categories: T[]) {
  return categories.filter((category) => !isReserveName(category.name));
}
