import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Empty } from "@/components/admin/ui";
import type { Total } from "@/utils/orders";

const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
const tick = { fill: "#94a3b8", fontSize: 12 };

/** One measure over time. */
export const TimeChart = ({ data, name, format }: {
  data: { label: string; value: number }[]; name: string; format: (n: number) => string;
}) => {
  if (!data.some((d) => d.value > 0)) return <Empty>Nothing in this period</Empty>;
  return (
    <div className="h-64" role="img" aria-label={`${name}: ${format(data.reduce((sum, d) => sum + d.value, 0))} in total`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: -8, right: 0, top: 4 }}>
          <CartesianGrid vertical={false} stroke="#1e293b" />
          <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} minTickGap={24} />
          <YAxis tick={tick} axisLine={false} tickLine={false} allowDecimals={false} tickFormatter={(n) => compact.format(n)} />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.05)" }}
            contentStyle={{ background: "#0f172a", border: "1px solid #334155", borderRadius: 8, fontSize: 13 }}
            labelStyle={{ color: "#94a3b8" }}
            itemStyle={{ color: "#f1f5f9" }}
            formatter={(value: number) => [format(value), name]}
          />
          <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

/** Totals side by side, each with its own figure, so it reads without hovering. */
export const BarList = ({ rows, format, note, empty }: {
  rows: Total[]; format: (n: number) => string; note?: (row: Total) => string; empty: string;
}) => {
  const max = Math.max(...rows.map((r) => r.value));
  if (rows.length === 0) return <Empty>{empty}</Empty>;
  return (
    <ul className="space-y-4">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex justify-between gap-4 text-sm">
            <span className="min-w-0 truncate text-slate-200">{row.label}{note && <span className="text-slate-500"> · {note(row)}</span>}</span>
            <span className="font-medium text-white">{format(row.value)}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-white/5">
            <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${max ? (row.value / max) * 100 : 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
};
