"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type ChartSeries = {
  key: string;
  label: string;
  points: Array<{ date: string; value: number }>;
};

const COLORS = [
  "#2563eb", // blue-600
  "#dc2626", // red-600
  "#16a34a", // green-600
  "#7c3aed", // violet-600
  "#ea580c", // orange-600
  "#0f766e", // teal-700
];

function mergeSeries(series: ChartSeries[]): Array<Record<string, string | number | null>> {
  const byDate = new Map<string, Record<string, string | number | null>>();

  for (const s of series) {
    for (const p of s.points) {
      const row = byDate.get(p.date) ?? { date: p.date };
      row[s.key] = p.value;
      byDate.set(p.date, row);
    }
  }

  return [...byDate.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

export function SeriesChart(props: { series: ChartSeries[]; yUnit?: string }) {
  const data = mergeSeries(props.series);

  if (props.series.length === 0) {
    return (
      <div className="rounded-xl border border-black/10 bg-white p-6 text-sm text-zinc-600 dark:border-white/15 dark:bg-black dark:text-zinc-400">
        No series selected (or no data for this selection).
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-black/10 bg-white p-4 dark:border-white/15 dark:bg-black">
      <div className="mb-3 flex items-baseline justify-between">
        <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Trend</div>
        {props.yUnit ? (
          <div className="text-xs text-zinc-500 dark:text-zinc-400">{props.yUnit}</div>
        ) : null}
      </div>
      <div className="h-[360px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ left: 8, right: 16, top: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,120,120,0.25)" />
            <XAxis dataKey="date" minTickGap={24} tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} width={72} />
            <Tooltip />
            <Legend />
            {props.series.map((s, idx) => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={COLORS[idx % COLORS.length]}
                dot={false}
                strokeWidth={2}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

