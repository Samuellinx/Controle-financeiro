import type { Metadata } from "next";
import { CalendarHeart, CheckCircle2, CircleDollarSign, Users } from "lucide-react";

import { formatCurrency, formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/session";

export const metadata: Metadata = {
  title: "Casamento",
};

export default async function WeddingPage() {
  const userId = await requireUserId();

  const [guests, tasks] = await Promise.all([
    prisma.weddingGuest.findMany({
      where: { userId },
      orderBy: [{ side: "asc" }, { name: "asc" }],
    }),
    prisma.weddingTask.findMany({
      where: { userId },
      orderBy: [{ plannedAmount: "desc" }, { title: "asc" }],
    }),
  ]);

  const confirmedGuests = guests.filter((guest) =>
    guest.status?.toLowerCase().includes("vai"),
  ).length;
  const plannedTotal = tasks.reduce(
    (total, task) => total + Number(task.plannedAmount ?? 0),
    0,
  );
  const eventDate = tasks.find((task) => task.dueDate)?.dueDate;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase text-emerald-700">
          Dados importados da planilha
        </p>
        <h1 className="mt-1 text-3xl font-semibold text-zinc-950">Casamento</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-600">
          Lista de convidados, tarefas e valores planejados extraidos da aba de casamento.
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <Metric
          icon={<Users className="size-5" aria-hidden="true" />}
          label="Convidados"
          value={String(guests.length)}
          detail={`${confirmedGuests} confirmado${confirmedGuests === 1 ? "" : "s"}`}
        />
        <Metric
          icon={<CircleDollarSign className="size-5" aria-hidden="true" />}
          label="Valor planejado"
          value={formatCurrency(plannedTotal)}
          detail={`${tasks.length} tarefa${tasks.length === 1 ? "" : "s"}`}
        />
        <Metric
          icon={<CalendarHeart className="size-5" aria-hidden="true" />}
          label="Data"
          value={eventDate ? formatDate(eventDate) : "Sem data"}
          detail="Aba Organizacao Casamento"
        />
      </section>

      <section className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
          <div className="border-b border-zinc-100 p-5">
            <h2 className="text-base font-semibold text-zinc-950">Convidados</h2>
            <p className="text-sm text-zinc-600">Nome, lado e status da lista.</p>
          </div>
          <div className="max-h-[640px] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-zinc-50 text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Nome</th>
                  <th className="px-4 py-3">Lado</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {guests.map((guest) => (
                  <tr key={guest.id}>
                    <td className="px-4 py-3 font-medium text-zinc-950">{guest.name}</td>
                    <td className="px-4 py-3 text-zinc-700">{guest.side ?? "-"}</td>
                    <td className="px-4 py-3 text-zinc-700">
                      {guest.status ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="size-3" aria-hidden="true" />
                          {guest.status}
                        </span>
                      ) : (
                        "Pendente"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white">
          <div className="border-b border-zinc-100 p-5">
            <h2 className="text-base font-semibold text-zinc-950">Tarefas e custos</h2>
            <p className="text-sm text-zinc-600">Itens planejados para organizacao.</p>
          </div>
          <div className="divide-y divide-zinc-100">
            {tasks.map((task) => (
              <article key={task.id} className="p-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="font-medium text-zinc-950">{task.title}</h3>
                    {task.notes ? (
                      <p className="mt-1 text-sm leading-6 text-zinc-600">{task.notes}</p>
                    ) : null}
                  </div>
                  <p className="font-semibold text-zinc-950">
                    {task.plannedAmount ? formatCurrency(Number(task.plannedAmount)) : "-"}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <article className="rounded-lg border border-zinc-200 bg-white p-5">
      <div className="flex size-10 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
        {icon}
      </div>
      <p className="mt-4 text-sm text-zinc-600">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-zinc-950">{value}</p>
      <p className="mt-1 text-sm text-zinc-500">{detail}</p>
    </article>
  );
}
