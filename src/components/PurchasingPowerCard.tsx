"use client";

import type { Dataset } from "@/lib/living-cost/schema";

type PurchasingPowerCardProps = {
  dataset: Dataset;
  selectedItemId: string;
  locationIds: string[];
};

type LocationValue = {
  locationId: string;
  label: string;
  latestValue: number;
  date: string;
};

function DollarIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  );
}

function ArrowIcon({ direction }: { direction: "up" | "down" }) {
  if (direction === "up") {
    return (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m18 15-6-6-6 6" />
      </svg>
    );
  }
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function formatMultiplier(ratio: number): string {
  if (ratio >= 10) {
    return `${Math.round(ratio)}x`;
  }
  if (ratio >= 2) {
    return `${ratio.toFixed(1)}x`;
  }
  // For smaller ratios, show percentage
  const pctMore = (ratio - 1) * 100;
  return `${Math.round(pctMore)}% more`;
}

function formatValue(value: number, unit?: string): string {
  if (unit === "USD" || unit?.startsWith("$")) {
    return `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  }
  return value.toLocaleString(undefined, { maximumFractionDigits: 1 });
}

export function PurchasingPowerCard({
  dataset,
  selectedItemId,
  locationIds,
}: PurchasingPowerCardProps) {
  // Get the selected item
  const item = dataset.items.find((i) => i.id === selectedItemId);
  if (!item) return null;

  // Get relevant series for the selected item and locations
  const relevantSeries = dataset.series.filter(
    (s) => s.itemId === selectedItemId && locationIds.includes(s.locationId)
  );

  if (relevantSeries.length < 2) {
    // Need at least 2 locations for comparison
    return null;
  }

  // Extract latest values for each location
  const locationValues: LocationValue[] = [];

  for (const s of relevantSeries) {
    const location = dataset.locations.find((l) => l.id === s.locationId);
    if (!location) continue;

    if (s.kind === "price") {
      const sortedPoints = [...s.points].sort((a, b) => b.date.localeCompare(a.date));
      const latest = sortedPoints[0];
      if (latest) {
        // Check if this location already has a value (avoid duplicates from multiple series)
        const existing = locationValues.find((lv) => lv.locationId === s.locationId);
        if (!existing) {
          locationValues.push({
            locationId: s.locationId,
            label: location.label.split(" • ")[1] || location.label,
            latestValue: latest.valueUSD,
            date: latest.date,
          });
        }
      }
    } else if (s.kind === "index") {
      const sortedPoints = [...s.points].sort((a, b) => b.date.localeCompare(a.date));
      const latest = sortedPoints[0];
      if (latest) {
        const existing = locationValues.find((lv) => lv.locationId === s.locationId);
        if (!existing) {
          locationValues.push({
            locationId: s.locationId,
            label: location.label.split(" • ")[1] || location.label,
            latestValue: latest.index,
            date: latest.date,
          });
        }
      }
    }
  }

  if (locationValues.length < 2) {
    return null;
  }

  // Sort by value to find cheapest and most expensive
  const sortedByValue = [...locationValues].sort((a, b) => a.latestValue - b.latestValue);
  const cheapest = sortedByValue[0];
  const mostExpensive = sortedByValue[sortedByValue.length - 1];

  // Calculate purchasing power ratio
  const ratio = mostExpensive.latestValue / cheapest.latestValue;

  // For index-based items, lower index means lower cost (relative to baseline)
  const isIndex = item.kind === "index";
  const unit = isIndex ? item.unit : "USD";

  // Build insight message
  const multiplierText = formatMultiplier(ratio);
  const isPriceData = item.kind === "price";

  // For price data: lower price = more affordable
  // For index data: lower index = lower relative cost increase
  const affordabilityMessage = isPriceData
    ? `Your dollar goes ${multiplierText} further for ${item.label.toLowerCase()} in ${cheapest.label} vs ${mostExpensive.label}`
    : `${item.label} costs have increased ${multiplierText} more in ${mostExpensive.label} than in ${cheapest.label}`;

  // Calculate spread info
  const spreadPct = ((mostExpensive.latestValue - cheapest.latestValue) / cheapest.latestValue) * 100;

  return (
    <div className="rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 to-teal-500/5 p-5 dark:from-emerald-500/20 dark:to-teal-500/10 dark:border-emerald-500/30">
      <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
        <DollarIcon />
        <span className="text-xs font-bold uppercase tracking-wider">Purchasing Power</span>
      </div>

      <p className="mt-3 text-lg font-semibold leading-snug text-zinc-900 dark:text-zinc-100">
        {affordabilityMessage}
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {/* Most Affordable */}
        <div className="rounded-xl bg-white/60 p-3 dark:bg-zinc-800/60">
          <div className="flex items-center gap-1.5 text-xs font-medium text-green-600 dark:text-green-400">
            <ArrowIcon direction="down" />
            <span>Most Affordable</span>
          </div>
          <div className="mt-1.5 text-base font-bold text-zinc-900 dark:text-zinc-100">
            {cheapest.label}
          </div>
          <div className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
            {formatValue(cheapest.latestValue, unit)} {!isPriceData && `(${unit})`}
          </div>
        </div>

        {/* Most Expensive */}
        <div className="rounded-xl bg-white/60 p-3 dark:bg-zinc-800/60">
          <div className="flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
            <ArrowIcon direction="up" />
            <span>Most Expensive</span>
          </div>
          <div className="mt-1.5 text-base font-bold text-zinc-900 dark:text-zinc-100">
            {mostExpensive.label}
          </div>
          <div className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
            {formatValue(mostExpensive.latestValue, unit)} {!isPriceData && `(${unit})`}
          </div>
        </div>
      </div>

      {/* Price spread summary */}
      <div className="mt-4 flex items-center justify-between border-t border-zinc-200/50 pt-3 dark:border-zinc-700/50">
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          Price spread across {locationValues.length} locations
        </span>
        <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
          {spreadPct.toFixed(0)}% difference
        </span>
      </div>
    </div>
  );
}
