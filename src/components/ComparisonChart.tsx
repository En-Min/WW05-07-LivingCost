"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from "recharts";
import type { ComparisonData } from "@/lib/living-cost/comparison";
import { formatDateLabel } from "@/lib/living-cost/comparison";

type ComparisonChartProps = {
  data: ComparisonData[];
  baseDate: string;
  compareDate: string;
  yUnit?: string;
  emptyMessage?: string;
};

function formatNumber(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return (value / 1_000_000).toFixed(1) + "M";
  if (abs >= 1_000) return (value / 1_000).toFixed(1) + "K";
  return value.toFixed(1);
}

function formatSignedPercent(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

export function ComparisonChart({
  data,
  baseDate,
  compareDate,
  emptyMessage = "No comparison data available",
}: ComparisonChartProps) {
  if (data.length === 0) {
    return (
      <div className="rounded-2xl border border-black/10 bg-white p-8 text-center text-sm text-zinc-500 shadow-sm dark:border-white/15 dark:bg-black dark:text-zinc-400">
        {emptyMessage}
      </div>
    );
  }

  // Prepare chart data with truncated labels
  const chartData = data.map((d) => ({
    ...d,
    shortLabel:
      d.locationLabel.length > 15
        ? d.locationLabel.substring(0, 15) + "..."
        : d.locationLabel,
  }));

  return (
    <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm dark:border-white/15 dark:bg-black">
      <div className="border-b border-black/5 px-4 py-3 dark:border-white/10">
        <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Change from {formatDateLabel(baseDate)} to {formatDateLabel(compareDate)}
        </div>
        <div className="mt-0.5 flex gap-4 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-red-500" />
            Increase
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-green-500" />
            Decrease
          </span>
        </div>
      </div>
      <div className="p-4">
        <ResponsiveContainer width="100%" height={Math.max(300, data.length * 50)}>
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 10, right: 30, left: 10, bottom: 10 }}
          >
            <XAxis
              type="number"
              tickFormatter={(v) => `${v}%`}
              stroke="#a1a1aa"
              fontSize={12}
            />
            <YAxis
              type="category"
              dataKey="shortLabel"
              width={120}
              stroke="#a1a1aa"
              fontSize={12}
              tick={{ fill: "#71717a" }}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || !payload[0]) return null;
                const d = payload[0].payload as ComparisonData & { shortLabel: string };
                return (
                  <div className="rounded-lg border border-black/10 bg-white p-3 text-sm shadow-lg dark:border-white/20 dark:bg-zinc-900">
                    <div className="font-medium text-zinc-900 dark:text-zinc-100">
                      {d.locationLabel}
                    </div>
                    <div className="mt-2 space-y-1 text-zinc-600 dark:text-zinc-300">
                      <div className="flex justify-between gap-4">
                        <span>{formatDateLabel(baseDate)}:</span>
                        <span className="font-medium tabular-nums">
                          {formatNumber(d.baseValue)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span>{formatDateLabel(compareDate)}:</span>
                        <span className="font-medium tabular-nums">
                          {formatNumber(d.compareValue)}
                        </span>
                      </div>
                      <div className="border-t border-black/10 pt-1 dark:border-white/10">
                        <div className="flex justify-between gap-4">
                          <span>Change:</span>
                          <span
                            className={`font-bold tabular-nums ${
                              d.changePct > 0
                                ? "text-red-600 dark:text-red-400"
                                : "text-green-600 dark:text-green-400"
                            }`}
                          >
                            {formatSignedPercent(d.changePct)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            <ReferenceLine x={0} stroke="#a1a1aa" strokeDasharray="3 3" />
            <Bar dataKey="changePct" radius={[0, 4, 4, 0]}>
              {chartData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.changePct > 0 ? "#ef4444" : "#22c55e"}
                  fillOpacity={0.8}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
