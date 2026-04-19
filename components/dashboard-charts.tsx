"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatCurrency } from "@/lib/format";

type CategoryChartItem = {
  name: string;
  value: number;
  color: string;
};

type DailyChartItem = {
  label: string;
  despesas: number;
  receitas: number;
};

type PaymentChartItem = {
  name: string;
  value: number;
};

type DashboardChartsProps = {
  categoryData: CategoryChartItem[];
  dailyData: DailyChartItem[];
  paymentData: PaymentChartItem[];
};

const fallbackColors = ["#059669", "#2563eb", "#dc2626", "#7c3aed", "#ea580c", "#0891b2"];

export function DashboardCharts({
  categoryData,
  dailyData,
  paymentData,
}: DashboardChartsProps) {
  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <section className="rounded-lg border border-zinc-200 bg-white p-5 lg:col-span-3">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-zinc-950">Movimento do mes</h2>
          <p className="text-sm text-zinc-600">Receitas e despesas por dia.</p>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dailyData} margin={{ left: 0, right: 12, top: 12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12 }}
                tickFormatter={(value) => formatCurrency(Number(value)).replace(/\u00a0/g, " ")}
              />
              <Tooltip formatter={(value) => formatCurrency(Number(value))} />
              <Legend />
              <Line type="monotone" dataKey="despesas" stroke="#dc2626" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="receitas" stroke="#059669" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-5 lg:col-span-2">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-zinc-950">Por categoria</h2>
          <p className="text-sm text-zinc-600">Distribuicao das despesas pagas.</p>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={categoryData}
                dataKey="value"
                nameKey="name"
                innerRadius={55}
                outerRadius={95}
                paddingAngle={2}
              >
                {categoryData.map((entry, index) => (
                  <Cell
                    key={entry.name}
                    fill={entry.color || fallbackColors[index % fallbackColors.length]}
                  />
                ))}
              </Pie>
              <Tooltip formatter={(value) => formatCurrency(Number(value))} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-5 lg:col-span-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-zinc-950">Forma de pagamento</h2>
          <p className="text-sm text-zinc-600">Total de despesas por metodo.</p>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={paymentData} margin={{ left: 0, right: 12, top: 12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12 }}
                tickFormatter={(value) => formatCurrency(Number(value)).replace(/\u00a0/g, " ")}
              />
              <Tooltip formatter={(value) => formatCurrency(Number(value))} />
              <Bar dataKey="value" fill="#0891b2" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
