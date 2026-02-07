"use client";

import type { ComparisonData } from "@/lib/living-cost/comparison";
import { formatDateLabel } from "@/lib/living-cost/comparison";

type ComparisonInsightCardsProps = {
  data: ComparisonData[];
  baseDate: string;
  compareDate: string;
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

function getMonthsBetween(baseDate: string, compareDate: string): number {
  const [baseYear, baseMonth] = baseDate.split("-").map(Number);
  const [compYear, compMonth] = compareDate.split("-").map(Number);
  return (compYear - baseYear) * 12 + (compMonth - baseMonth);
}

export function ComparisonInsightCards({ data, baseDate, compareDate }: ComparisonInsightCardsProps) {
  if (data.length === 0) {
    return null;
  }

  const insights: Insight[] = [];

  // Sort by change to find highest and lowest
  const sortedByChange = [...data].sort((a, b) => b.changePct - a.changePct);
  const highest = sortedByChange[0];
  const lowest = sortedByChange[sortedByChange.length - 1];

  // Highest increase
  if (highest) {
    insights.push({
      label: "Biggest Increase",
      value: `+${highest.changePct.toFixed(1)}%`,
      subtext: highest.locationLabel,
      trend: "up",
      color: "red",
    });
  }

  // Lowest increase (or decrease)
  if (lowest && sortedByChange.length > 1) {
    insights.push({
      label: lowest.changePct < 0 ? "Biggest Decrease" : "Smallest Increase",
      value:
        lowest.changePct > 0
          ? `+${lowest.changePct.toFixed(1)}%`
          : `${lowest.changePct.toFixed(1)}%`,
      subtext: lowest.locationLabel,
      trend: lowest.changePct > 0 ? "up" : "down",
      color: "green",
    });
  }

  // Average change
  const avgChange = data.reduce((sum, d) => sum + d.changePct, 0) / data.length;
  insights.push({
    label: "Average Change",
    value: avgChange > 0 ? `+${avgChange.toFixed(1)}%` : `${avgChange.toFixed(1)}%`,
    subtext: `Across ${data.length} locations`,
    trend: avgChange > 10 ? "up" : avgChange < 0 ? "down" : "neutral",
    color: "blue",
  });

  // Time period
  const months = getMonthsBetween(baseDate, compareDate);
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  const periodText =
    years > 0
      ? remainingMonths > 0
        ? `${years}y ${remainingMonths}mo`
        : `${years} years`
      : `${months} months`;

  insights.push({
    label: "Time Period",
    value: periodText,
    subtext: `${formatDateLabel(baseDate)} → ${formatDateLabel(compareDate)}`,
    trend: "neutral",
    color: "amber",
  });

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {insights.map((insight, i) => (
        <InsightCard key={i} insight={insight} />
      ))}
    </div>
  );
}
