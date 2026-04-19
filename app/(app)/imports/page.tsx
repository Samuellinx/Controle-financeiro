import type { Metadata } from "next";

import { formatCurrency } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = {
  title: "Planilha",
};

export default async function ImportsPage() {
  const userId = await requireUserId();

  const [notes, importedExpenses, importedGuests] = await Promise.all([
    prisma.spreadsheetNote.findMany({
      where: { userId },
      orderBy: [{ sourceSheet: "asc" }, { sourceRow: "asc" }],
    }),
    prisma.expense.count({
      where: {
        userId,
        importKey: {
          not: null,
        },
      },
    }),
    prisma.weddingGuest.count({
      where: {
        userId,
        importKey: {
          not: null,
        },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase text-emerald-700">
          Auditoria de importacao
        </p>
        <h1 className="mt-1 text-3xl font-semibold text-zinc-950">Planilha</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-600">
          Resumos e observacoes que vieram da planilha e nao sao lancamentos financeiros diretos.
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <Summary label="Lancamentos importados" value={String(importedExpenses)} />
        <Summary label="Convidados importados" value={String(importedGuests)} />
        <Summary label="Notas importadas" value={String(notes.length)} />
      </section>

      <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        <div className="border-b border-zinc-100 p-5">
          <h2 className="text-base font-semibold text-zinc-950">Notas da planilha</h2>
          <p className="text-sm text-zinc-600">Saldos, metas, linhas de resumo e observacoes.</p>
        </div>
        <div className="divide-y divide-zinc-100">
          {notes.length ? (
            notes.map((note) => (
              <article key={note.id} className="p-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="font-medium text-zinc-950">{note.title}</h3>
                    <p className="mt-1 text-sm text-zinc-500">
                      {note.sourceSheet}
                      {note.sourceRow ? `, linha ${note.sourceRow}` : ""}
                      {note.sourceColumn ? `, coluna ${note.sourceColumn}` : ""}
                    </p>
                    {note.note ? (
                      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-zinc-600">
                        {note.note}
                      </p>
                    ) : null}
                  </div>
                  <p className="font-semibold text-zinc-950">
                    {note.value ? formatCurrency(Number(note.value)) : "-"}
                  </p>
                </div>
              </article>
            ))
          ) : (
            <div className="p-5 text-sm text-zinc-600">Nenhuma nota importada ainda.</div>
          )}
        </div>
      </section>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-lg border border-zinc-200 bg-white p-5">
      <p className="text-sm text-zinc-600">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-zinc-950">{value}</p>
    </article>
  );
}
