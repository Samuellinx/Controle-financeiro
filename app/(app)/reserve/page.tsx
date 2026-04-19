import type { Metadata } from "next";

import { deleteReserveEntry, createReserveEntry } from "@/app/(app)/reserve/actions";
import { ReserveEntryForm } from "@/components/reserve-entry-form";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatCurrency, formatDate, formatDateInput, getMonthRange } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = {
  title: "Reserva",
};

type ReservePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ReservePage({ searchParams }: ReservePageProps) {
  const userId = await requireUserId();
  const params = await searchParams;
  const monthRange = getMonthRange();

  const entries = await prisma.reserveEntry.findMany({
    where: {
      userId,
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });

  const totalReserve = sumEntries(entries);
  const monthReserve = sumEntries(
    entries.filter((entry) => entry.date >= monthRange.start && entry.date < monthRange.end),
  );
  const importedCount = entries.filter((entry) => entry.importKey).length;
  const lastEntry = entries[0];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase text-emerald-700">
          Controle separado
        </p>
        <h1 className="mt-1 text-3xl font-semibold text-zinc-950">Reserva</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-600">
          Acompanhe valores guardados fora dos lancamentos de gastos e receitas.
        </p>
      </div>

      <FeedbackMessage params={params} />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Summary label="Reserva acumulada" value={formatCurrency(totalReserve)} />
        <Summary label="Reserva deste mes" value={formatCurrency(monthReserve)} />
        <Summary label="Lancamentos" value={String(entries.length)} />
        <Summary
          label="Ultima reserva"
          value={lastEntry ? formatDate(lastEntry.date) : "-"}
          description={
            importedCount
              ? `${importedCount} importada${importedCount === 1 ? "" : "s"} da planilha`
              : "Nenhuma reserva importada"
          }
        />
      </section>

      <ReserveEntryForm action={createReserveEntry} defaultDate={formatDateInput(new Date())} />

      {entries.length ? (
        <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
          <div className="border-b border-zinc-100 p-5">
            <h2 className="text-base font-semibold text-zinc-950">Historico de reserva</h2>
            <p className="text-sm text-zinc-600">
              Valores importados e cadastrados manualmente nesta aba.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-zinc-50 text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Titulo</th>
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3">Pessoa</th>
                  <th className="px-4 py-3">Classificacao</th>
                  <th className="px-4 py-3 text-right">Valor</th>
                  <th className="px-4 py-3 text-right">Acoes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {entries.map((entry) => (
                  <tr key={entry.id} className="align-top">
                    <td className="px-4 py-4">
                      <p className="font-medium text-zinc-950">{entry.title}</p>
                      {entry.notes ? (
                        <p className="mt-1 max-w-xs text-xs leading-5 text-zinc-500">
                          {entry.notes}
                        </p>
                      ) : null}
                      {entry.sourceSheet ? (
                        <p className="mt-1 text-xs leading-5 text-zinc-400">
                          Importado de {entry.sourceSheet}
                          {entry.sourceRow ? `, linha ${entry.sourceRow}` : ""}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-4 text-zinc-700">{formatDate(entry.date)}</td>
                    <td className="px-4 py-4 text-zinc-700">{entry.person ?? "-"}</td>
                    <td className="px-4 py-4 text-zinc-700">{entry.installment ?? "-"}</td>
                    <td className="px-4 py-4 text-right font-semibold text-emerald-700">
                      {formatCurrency(Number(entry.amount))}
                    </td>
                    <td className="px-4 py-4">
                      <form action={deleteReserveEntry} className="flex justify-end">
                        <input type="hidden" name="id" value={entry.id} />
                        <ConfirmSubmitButton message={`Excluir ${entry.title}?`}>
                          Excluir
                        </ConfirmSubmitButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <EmptyState
          title="Nenhuma reserva cadastrada"
          description="Adicione um valor de reserva ou importe a planilha para preencher o historico."
        />
      )}
    </div>
  );
}

function Summary({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description?: string;
}) {
  return (
    <article className="rounded-lg border border-zinc-200 bg-white p-5">
      <p className="text-sm text-zinc-600">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-zinc-950">{value}</p>
      {description ? <p className="mt-1 text-sm text-zinc-600">{description}</p> : null}
    </article>
  );
}

function sumEntries(entries: Array<{ amount: unknown }>) {
  return entries.reduce((total, entry) => total + Number(entry.amount), 0);
}

function getSingleParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value ?? "";
}

function FeedbackMessage({
  params,
}: {
  params: Record<string, string | string[] | undefined>;
}) {
  const created = getSingleParam(params.created);
  const deleted = getSingleParam(params.deleted);
  const message =
    (created && "Reserva adicionada.") || (deleted && "Reserva removida.");

  if (!message) {
    return null;
  }

  return (
    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
      {message}
    </div>
  );
}
