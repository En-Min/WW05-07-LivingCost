import { shiftYearMonth, type YearMonth } from "./date";

export function computeYoY(
  points: Array<{ date: YearMonth; value: number }>,
): Array<{ date: YearMonth; yoyPct: number | null }> {
  const byDate = new Map<YearMonth, number>();
  for (const point of points) byDate.set(point.date, point.value);

  return points.map(({ date, value }) => {
    const prevDate = shiftYearMonth(date, -12);
    const prevValue = byDate.get(prevDate);
    if (prevValue === undefined) return { date, yoyPct: null };
    return { date, yoyPct: ((value / prevValue) - 1) * 100 };
  });
}

export function normalizeIndex(
  points: Array<{ date: YearMonth; value: number }>,
  options: { baseDate: YearMonth; baseValue?: number },
): Array<{ date: YearMonth; value: number }> {
  const baseValue = options.baseValue ?? 100;
  const basePoint = points.find((p) => p.date === options.baseDate);
  if (!basePoint) {
    throw new Error(`Base date not found: ${options.baseDate}`);
  }

  return points.map((p) => ({
    date: p.date,
    value: (p.value * baseValue) / basePoint.value,
  }));
}

