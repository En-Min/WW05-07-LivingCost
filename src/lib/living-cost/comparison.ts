import type { Dataset } from "./schema";

export type ComparisonData = {
  seriesId: string;
  locationLabel: string;
  baseValue: number;
  compareValue: number;
  changePct: number;
  method: "observed" | "estimated" | "official";
  coverage: string;
  sourceIds: string[];
};

/**
 * Extract all unique dates from series matching the given itemId
 */
export function getAvailableDates(dataset: Dataset, itemId: string): string[] {
  const dates = new Set<string>();

  for (const series of dataset.series) {
    if (series.itemId !== itemId) continue;
    for (const point of series.points) {
      dates.add(point.date);
    }
  }

  return Array.from(dates).sort();
}

/**
 * Find a point at a specific date in a series
 */
function findPointAtDate<T extends { date: string }>(
  points: T[],
  date: string
): T | null {
  return points.find((p) => p.date === date) ?? null;
}

/**
 * Calculate comparison data between two dates for all matching series
 */
export function calculateComparison(
  dataset: Dataset,
  itemId: string,
  locationIds: string[],
  baseDate: string,
  compareDate: string,
  currencyView: "USD" | "LOCAL",
  methodFilter: Record<string, boolean>
): ComparisonData[] {
  const results: ComparisonData[] = [];

  // Ensure dates are in correct order
  const [earlierDate, laterDate] =
    baseDate <= compareDate ? [baseDate, compareDate] : [compareDate, baseDate];

  for (const series of dataset.series) {
    // Filter by item and location
    if (series.itemId !== itemId) continue;
    if (!locationIds.includes(series.locationId)) continue;

    // Filter by method
    if (!methodFilter[series.method]) continue;

    const location = dataset.locations.find((l) => l.id === series.locationId);
    if (!location) continue;

    // Extract values based on series kind and currency view
    let baseValue: number;
    let compareValue: number;

    if (series.kind === "price") {
      const basePoint = findPointAtDate(series.points, earlierDate);
      const comparePoint = findPointAtDate(series.points, laterDate);
      if (!basePoint || !comparePoint) continue;

      baseValue =
        currencyView === "USD" ? basePoint.valueUSD : basePoint.valueLocal;
      compareValue =
        currencyView === "USD" ? comparePoint.valueUSD : comparePoint.valueLocal;
    } else {
      // Index series - currency doesn't apply
      const basePoint = findPointAtDate(series.points, earlierDate);
      const comparePoint = findPointAtDate(series.points, laterDate);
      if (!basePoint || !comparePoint) continue;

      baseValue = basePoint.index;
      compareValue = comparePoint.index;
    }

    // Calculate percentage change, handle division by zero
    const changePct =
      baseValue !== 0 ? ((compareValue / baseValue) - 1) * 100 : null;

    if (changePct === null || !Number.isFinite(changePct)) continue;

    results.push({
      seriesId: series.id,
      locationLabel: location.label,
      baseValue,
      compareValue,
      changePct,
      method: series.method,
      coverage: series.coverage,
      sourceIds: series.sourceIds,
    });
  }

  // Sort by change percentage (highest first)
  return results.sort((a, b) => b.changePct - a.changePct);
}

/**
 * Format a YYYY-MM date as a readable string
 */
export function formatDateLabel(date: string): string {
  const [year, month] = date.split("-");
  if (!month) return year; // Year-only format

  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const monthIndex = parseInt(month, 10) - 1;
  return `${monthNames[monthIndex]} ${year}`;
}
