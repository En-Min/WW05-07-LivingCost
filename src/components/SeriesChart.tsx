"use client";

import type { ReactNode } from "react";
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
  method?: "observed" | "estimated" | "official";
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

function parseDateKey(raw: string): number | null {
  if (/^\d{4}$/.test(raw)) return Date.UTC(Number(raw), 0, 1);
  const match = raw.match(/^(\d{4})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) return null;
  return Date.UTC(year, month - 1, 1);
}

function formatDateLabel(raw: unknown): string {
  const value = typeof raw === "string" ? raw : String(raw ?? "");
  const key = parseDateKey(value);
  if (key === null) return value;
  if (/^\d{4}$/.test(value)) return value;
  return new Intl.DateTimeFormat(undefined, { month: "short", year: "numeric" }).format(new Date(key));
}

function formatCompactNumber(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)}B`;
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (abs >= 10_000) return `${(value / 1_000).toFixed(0)}k`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function strokeDasharray(method?: ChartSeries["method"]): string | undefined {
  switch (method) {
    case "estimated":
      return "6 4";
    case "official":
      return "2 2";
    case "observed":
    default:
      return undefined;
  }
}

function TooltipContainer(props: { children: ReactNode }) {
  return (
    <div className="min-w-[220px] rounded-xl border border-black/10 bg-white/95 p-3 text-sm shadow-lg backdrop-blur dark:border-white/15 dark:bg-black/85">
      {props.children}
    </div>
  );
}

function mergeSeries(series: ChartSeries[]): Array<Record<string, string | number | null>> {
  const byDate = new Map<string, Record<string, string | number | null>>();

  for (const s of series) {
    for (const p of s.points) {
      const row = byDate.get(p.date) ?? { date: p.date };
      row[s.key] = p.value;
      byDate.set(p.date, row);
    }
  }

  return [...byDate.values()].sort((a, b) => {
    const aKey = typeof a.date === "string" ? parseDateKey(a.date) : null;
    const bKey = typeof b.date === "string" ? parseDateKey(b.date) : null;
    if (aKey !== null && bKey !== null) return aKey - bKey;
    return String(a.date).localeCompare(String(b.date));
  });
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
    <div className="rounded-2xl border border-black/10 bg-white p-4 text-zinc-600 shadow-sm dark:border-white/15 dark:bg-black dark:text-zinc-300">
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
            <XAxis
              dataKey="date"
              minTickGap={24}
              tick={{ fontSize: 12, fill: "currentColor" }}
              tickFormatter={formatDateLabel}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={{ fontSize: 12, fill: "currentColor" }}
              width={72}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => (typeof v === "number" ? formatCompactNumber(v) : String(v))}
            />
            <Tooltip
              content={({ active, label, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const rows = payload
                  .map((p) => ({
                    name: String(p.name ?? p.dataKey ?? ""),
                    value: typeof p.value === "number" ? p.value : null,
                    color: typeof p.color === "string" ? p.color : "#64748b",
                  }))
                  .filter((r) => r.name.length > 0 && r.value !== null);

                if (rows.length === 0) return null;

                return (
                  <TooltipContainer>
                    <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">{formatDateLabel(label)}</div>
                    <div className="mt-2 space-y-1">
                      {rows.map((r) => (
                        <div key={r.name} className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-200">
                            <span className="h-2 w-2 rounded-full" style={{ background: r.color }} />
                            <span className="line-clamp-1">{r.name}</span>
                          </div>
                          <div className="text-xs font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
                            {formatCompactNumber(r.value)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </TooltipContainer>
                );
              }}
            />
            <Legend
              wrapperStyle={{ paddingTop: 8 }}
              content={({ payload }) => {
                const items = (payload ?? []) as Array<{ value?: unknown; color?: unknown }>;
                return (
                  <div className="flex flex-wrap gap-x-4 gap-y-2 px-2 text-xs text-zinc-600 dark:text-zinc-300">
                    {items.map((it) => (
                      <div key={String(it.value)} className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: typeof it.color === "string" ? it.color : "#64748b" }}
                        />
                        <span className="max-w-[260px] truncate">{String(it.value)}</span>
                      </div>
                    ))}
                  </div>
                );
              }}
            />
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
                strokeDasharray={strokeDasharray(s.method)}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
