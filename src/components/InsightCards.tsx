"use client";

import type { Dataset } from "@/lib/living-cost/schema";

type InsightCardsProps = {
  dataset: Dataset;
  selectedItemId: string;
  locationIds: string[];
};

type Insight = {
  label: string;
  value: string;
  subtext: string;
  trend: "up" | "down" | "neutral";
  color: "red" | "green" | "blue" | "amber";
};

function TrendIcon({ trend }: { trend: Insight["trend"] }) {
  if (trend === "up") {
    return (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
      </svg>
    );
  }
  if (trend === "down") {
    return (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
      </svg>
    );
  }
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14" />
    </svg>
  );
}

function InsightCard({ insight }: { insight: Insight }) {
  const colorClasses = {
    red: "from-red-500/10 to-red-500/5 border-red-500/20 dark:from-red-500/20 dark:to-red-500/10 dark:border-red-500/30",
    green: "from-green-500/10 to-green-500/5 border-green-500/20 dark:from-green-500/20 dark:to-green-500/10 dark:border-green-500/30",
    blue: "from-blue-500/10 to-blue-500/5 border-blue-500/20 dark:from-blue-500/20 dark:to-blue-500/10 dark:border-blue-500/30",
    amber: "from-amber-500/10 to-amber-500/5 border-amber-500/20 dark:from-amber-500/20 dark:to-amber-500/10 dark:border-amber-500/30",
  };

  const trendColors = {
    up: "text-red-600 dark:text-red-400",
    down: "text-green-600 dark:text-green-400",
    neutral: "text-zinc-500 dark:text-zinc-400",
  };

  return (
    <div className={`rounded-2xl border bg-gradient-to-br p-4 ${colorClasses[insight.color]}`}>
      <div className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
        {insight.label}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{insight.value}</span>
        <span className={`flex items-center gap-1 text-sm font-medium ${trendColors[insight.trend]}`}>
          <TrendIcon trend={insight.trend} />
        </span>
      </div>
      <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{insight.subtext}</div>
    </div>
  );
}

export function InsightCards({ dataset, selectedItemId, locationIds }: InsightCardsProps) {
  const insights: Insight[] = [];

  // Get the selected item's series
  const relevantSeries = dataset.series.filter(
    (s) => s.itemId === selectedItemId && locationIds.includes(s.locationId)
  );

  if (relevantSeries.length === 0) {
    return null;
  }

  // Calculate insights based on the data
  const seriesWithChange: Array<{
    locationId: string;
    label: string;
    changePct: number;
    latestValue: number;
    latestYoY: number | null;
  }> = [];

  for (const s of relevantSeries) {
    const location = dataset.locations.find((l) => l.id === s.locationId);
    if (!location) continue;

    if (s.kind === "index") {
      const points = [...s.points].sort((a, b) => a.date.localeCompare(b.date));
      if (points.length < 2) continue;
      const first = points[0];
      const last = points[points.length - 1];
      const changePct = ((last.index / first.index) - 1) * 100;
      seriesWithChange.push({
        locationId: s.locationId,
        label: location.label,
        changePct,
        latestValue: last.index,
        latestYoY: last.yoyPct,
      });
    } else if (s.kind === "price") {
      const points = [...s.points].sort((a, b) => a.date.localeCompare(b.date));
      if (points.length < 2) continue;
      const first = points[0];
      const last = points[points.length - 1];
      const changePct = ((last.valueUSD / first.valueUSD) - 1) * 100;
      seriesWithChange.push({
        locationId: s.locationId,
        label: location.label,
        changePct,
        latestValue: last.valueUSD,
        latestYoY: null,
      });
    }
  }

  if (seriesWithChange.length === 0) {
    return null;
  }

  // Find highest change since 2015
  const sortedByChange = [...seriesWithChange].sort((a, b) => b.changePct - a.changePct);
  const highest = sortedByChange[0];
  const lowest = sortedByChange[sortedByChange.length - 1];

  if (highest) {
    insights.push({
      label: "Highest Increase",
      value: `+${highest.changePct.toFixed(1)}%`,
      subtext: highest.label.split(" • ")[1] || highest.label,
      trend: "up",
      color: "red",
    });
  }

  if (lowest && sortedByChange.length > 1) {
    insights.push({
      label: "Lowest Increase",
      value: lowest.changePct > 0 ? `+${lowest.changePct.toFixed(1)}%` : `${lowest.changePct.toFixed(1)}%`,
      subtext: lowest.label.split(" • ")[1] || lowest.label,
      trend: lowest.changePct > 0 ? "up" : "down",
      color: "green",
    });
  }

  // Average change
  const avgChange = seriesWithChange.reduce((sum, s) => sum + s.changePct, 0) / seriesWithChange.length;
  insights.push({
    label: "Average Change",
    value: avgChange > 0 ? `+${avgChange.toFixed(1)}%` : `${avgChange.toFixed(1)}%`,
    subtext: `Across ${seriesWithChange.length} locations`,
    trend: avgChange > 10 ? "up" : avgChange < 0 ? "down" : "neutral",
    color: "blue",
  });

  // Latest YoY (if available)
  const withYoY = seriesWithChange.filter((s) => s.latestYoY !== null);
  if (withYoY.length > 0) {
    const avgYoY = withYoY.reduce((sum, s) => sum + (s.latestYoY ?? 0), 0) / withYoY.length;
    insights.push({
      label: "Latest YoY Inflation",
      value: avgYoY > 0 ? `+${avgYoY.toFixed(1)}%` : `${avgYoY.toFixed(1)}%`,
      subtext: "Year-over-year average",
      trend: avgYoY > 3 ? "up" : avgYoY < 0 ? "down" : "neutral",
      color: "amber",
    });
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {insights.map((insight, i) => (
        <InsightCard key={i} insight={insight} />
      ))}
    </div>
  );
}
