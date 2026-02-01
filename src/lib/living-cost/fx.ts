import type { YearMonth } from "./date";

export type FxQuote = "USD_PER_LOCAL" | "LOCAL_PER_USD";

export function dailyToMonthlyAverage(
  daily: Array<{ date: string; value: number | null }>,
): Array<{ date: YearMonth; value: number }> {
  const totals = new Map<YearMonth, { sum: number; count: number }>();

  for (const row of daily) {
    if (row.value === null) continue;
    const ym = row.date.slice(0, 7) as YearMonth;
    const agg = totals.get(ym) ?? { sum: 0, count: 0 };
    agg.sum += row.value;
    agg.count += 1;
    totals.set(ym, agg);
  }

  return [...totals.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, { sum, count }]) => ({
      date,
      value: Number((sum / count).toFixed(10)),
    }));
}

export function convertLocalToUsd(args: {
  localAmount: number;
  yearMonth: YearMonth;
  monthlyFx: Array<{ date: YearMonth; value: number }>;
  quote: FxQuote;
}): number {
  const fx = args.monthlyFx.find((p) => p.date === args.yearMonth);
  if (!fx) throw new Error(`FX rate not found for ${args.yearMonth}`);

  if (args.quote === "USD_PER_LOCAL") return args.localAmount * fx.value;
  return args.localAmount / fx.value;
}

