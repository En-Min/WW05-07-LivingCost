"use client";

import { useEffect, useMemo, useState } from "react";

import { DatasetSchema, type Dataset } from "@/lib/living-cost/schema";
import { getAvailableDates, calculateComparison } from "@/lib/living-cost/comparison";
import { Badge } from "@/components/ui/Badge";
import { InsightCards } from "./InsightCards";
import { PurchasingPowerCard } from "./PurchasingPowerCard";
import { LoadingSkeleton } from "./LoadingSkeleton";
import { SeriesChart, type ChartSeries } from "./SeriesChart";
import { SeriesTable, type TableRow } from "./SeriesTable";
import { ComparisonChart } from "./ComparisonChart";
import { ComparisonTable, type ComparisonRow } from "./ComparisonTable";
import { ComparisonInsightCards } from "./ComparisonInsightCards";
import { DatePicker } from "./DatePicker";
import { MethodologyInfo } from "./MethodologyInfo";

type CurrencyView = "USD" | "LOCAL";

// Category Icons as inline SVG components
const CategoryIcons = {
  Food: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
      <path d="M7 2v20" />
      <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
    </svg>
  ),
  Housing: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
  Transportation: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8C1.4 11.3 1 12.1 1 13v3c0 .6.4 1 1 1h2" />
      <circle cx="7" cy="17" r="2" />
      <path d="M9 17h6" />
      <circle cx="17" cy="17" r="2" />
    </svg>
  ),
  Others: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="7" height="7" x="3" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="14" rx="1" />
      <rect width="7" height="7" x="3" y="14" rx="1" />
    </svg>
  ),
  Inflation: () => (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3v18h18" />
      <path d="m19 9-5 5-4-4-3 3" />
    </svg>
  ),
};

function getCategoryIcon(aspect: string) {
  const normalized = aspect.toLowerCase();
  if (normalized.includes("food")) return CategoryIcons.Food;
  if (normalized.includes("housing")) return CategoryIcons.Housing;
  if (normalized.includes("transport")) return CategoryIcons.Transportation;
  if (normalized.includes("inflation") || normalized.includes("cpi") || normalized.includes("index")) return CategoryIcons.Inflation;
  return CategoryIcons.Others;
}

function uniq<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}

function byId<T extends { id: string }>(arr: T[], id: string): T | undefined {
  return arr.find((x) => x.id === id);
}

export function LivingCostExplorer() {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [selectedLocationIds, setSelectedLocationIds] = useState<string[]>([
    "us_palo_alto",
    "us_new_york",
    "us_portland",
    "nl_amsterdam",
    "tw_taipei",
    "jp_tokyo",
  ]);
  const [selectedItemId, setSelectedItemId] = useState<string>("housing_rent");
  const [currencyView, setCurrencyView] = useState<CurrencyView>("USD");
  const [methodFilter, setMethodFilter] = useState<Record<string, boolean>>({
    observed: true,
    estimated: true,
    official: true,
  });
  const [comparisonMode, setComparisonMode] = useState<boolean>(false);
  const [baseDate, setBaseDate] = useState<string>("2015-01");
  const [compareDate, setCompareDate] = useState<string>("2024-12");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const resp = await fetch("/data/v1.json", { cache: "no-store" });
        if (!resp.ok) throw new Error(`Failed to load dataset: HTTP ${resp.status}`);
        const json = await resp.json();
        const parsed = DatasetSchema.parse(json);
        if (!cancelled) setDataset(parsed);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Unknown error");
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const locationIds = useMemo(() => {
    if (!dataset) return selectedLocationIds;
    return uniq(selectedLocationIds).filter((id) => dataset.locations.some((l) => l.id === id));
  }, [dataset, selectedLocationIds]);

  const currentItem = useMemo(() => {
    if (!dataset) return null;
    return byId(dataset.items, selectedItemId) ?? dataset.items[0] ?? null;
  }, [dataset, selectedItemId]);

  const itemsByAspect = useMemo(() => {
    if (!dataset) return [];
    const aspects = uniq(dataset.items.map((i) => i.aspect));
    return aspects.map((aspect) => ({
      aspect,
      items: dataset.items.filter((i) => i.aspect === aspect),
    }));
  }, [dataset]);

  const filteredSeries = useMemo(() => {
    if (!dataset || !currentItem) return [];
    return dataset.series.filter((s) => {
      if (s.itemId !== currentItem.id) return false;
      if (!locationIds.includes(s.locationId)) return false;
      return methodFilter[s.method] ?? false;
    });
  }, [dataset, currentItem, locationIds, methodFilter]);

  const chartSeries = useMemo<ChartSeries[]>(() => {
    if (!dataset) return [];

    return filteredSeries.map((s) => {
      const location = byId(dataset.locations, s.locationId);
      const label = `${location?.label ?? s.locationId} (${s.method})`;

      if (s.kind === "price") {
        const points = s.points.map((p) => ({
          date: p.date,
          value: currencyView === "USD" ? p.valueUSD : p.valueLocal,
        }));
        return { key: s.id, label, method: s.method, points };
      }

      const points = s.points.map((p) => ({ date: p.date, value: p.index }));
      return { key: s.id, label, method: s.method, points };
    });
  }, [dataset, filteredSeries, currencyView]);

  const tableRows = useMemo<TableRow[]>(() => {
    if (!dataset || !currentItem) return [];

    const rows: TableRow[] = [];

    for (const s of filteredSeries) {
      const location = byId(dataset.locations, s.locationId);
      const label = `${location?.label ?? s.locationId}`;

      if (s.kind === "price") {
        const points = [...s.points].sort((a, b) => a.date.localeCompare(b.date));
        if (points.length === 0) continue;
        const first = points[0];
        const last = points[points.length - 1];
        const latestValue = currencyView === "USD" ? last.valueUSD : last.valueLocal;
        const firstValue = currencyView === "USD" ? first.valueUSD : first.valueLocal;
        const changeSinceStartPct = firstValue === 0 ? null : ((latestValue / firstValue) - 1) * 100;

        rows.push({
          seriesId: s.id,
          seriesLabel: label,
          method: s.method,
          coverage: s.coverage,
          sourceIds: s.sourceIds,
          latestDate: last.date,
          latestValue,
          valueUnit: currencyView === "USD" ? "USD" : (location?.currency ?? undefined),
          changeSinceStartPct,
        });
        continue;
      }

      const points = [...s.points].sort((a, b) => a.date.localeCompare(b.date));
      if (points.length === 0) continue;
      const first = points[0];
      const last = points[points.length - 1];
      const changeSinceStartPct = first.index === 0 ? null : ((last.index / first.index) - 1) * 100;

      rows.push({
        seriesId: s.id,
        seriesLabel: label,
        method: s.method,
        coverage: s.coverage,
        sourceIds: s.sourceIds,
        latestDate: last.date,
        latestValue: last.index,
        valueUnit: currentItem.unit,
        changeSinceStartPct,
        latestYoYPct: last.yoyPct,
      });
    }

    return rows;
  }, [dataset, currentItem, filteredSeries, currencyView]);

  const yUnit = useMemo(() => {
    if (!dataset || !currentItem) return undefined;
    if (currentItem.kind === "index") return currentItem.unit;
    if (currencyView === "USD") return "USD";

    const currencies = uniq(
      filteredSeries
        .map((s) => byId(dataset.locations, s.locationId)?.currency)
        .filter((c): c is string => typeof c === "string" && c.length > 0),
    );
    if (currencies.length === 1) return currencies[0];
    if (currencies.length > 1) return "Local (mixed)";
    return "Local currency";
  }, [dataset, currentItem, currencyView, filteredSeries]);

  const availableDates = useMemo(() => {
    if (!dataset || !currentItem) return [];
    return getAvailableDates(dataset, currentItem.id);
  }, [dataset, currentItem]);

  const comparisonData = useMemo(() => {
    if (!dataset || !currentItem || !comparisonMode) return [];
    return calculateComparison(
      dataset,
      currentItem.id,
      locationIds,
      baseDate,
      compareDate,
      currencyView,
      methodFilter
    );
  }, [dataset, currentItem, comparisonMode, locationIds, baseDate, compareDate, currencyView, methodFilter]);

  const comparisonRows = useMemo<ComparisonRow[]>(() => {
    if (!dataset || !currentItem || !comparisonMode) return [];

    return comparisonData.map((d) => ({
      seriesId: d.seriesId,
      seriesLabel: d.locationLabel,
      method: d.method,
      coverage: d.coverage,
      sourceIds: d.sourceIds,
      baseDate,
      baseValue: d.baseValue,
      compareDate,
      compareValue: d.compareValue,
      changePct: d.changePct,
      valueUnit: yUnit,
    }));
  }, [dataset, currentItem, comparisonMode, comparisonData, baseDate, compareDate, yUnit]);

  const emptyMessage = useMemo(() => {
    if (!dataset || !currentItem) return "No data available.";
    if (locationIds.length === 0) return "Select at least one location to view data.";
    if (!Object.values(methodFilter).some(Boolean)) return "Select at least one series type to view data.";

    // Check if this is a housing price item (actual prices, not index)
    const isHousingPrice = currentItem.id === "housing_buy" || currentItem.id === "housing_rent";
    if (isHousingPrice) {
      const usLocations = locationIds.filter((id) => id.startsWith("us_"));
      if (usLocations.length === 0) {
        return "Housing price data (actual $ values) is only available for US cities. Select a US city, or use 'Housing Price Index' to compare housing cost trends across all countries.";
      }
    }

    // Taiwan only has overall CPI
    const onlyTaiwan = locationIds.length === 1 && locationIds[0] === "tw_taipei";
    if (onlyTaiwan && currentItem.id !== "cpi_all") {
      return "Taiwan currently only has overall CPI data. Select additional locations or choose 'Consumer Price Index (All items)'.";
    }

    return "No data available for this selection. Try selecting different locations or items.";
  }, [dataset, currentItem, locationIds, methodFilter]);

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-12">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">Living Cost Explorer</h1>
        <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-800 dark:text-red-200">
          {error}
        </p>
      </div>
    );
  }

  if (!dataset || !currentItem) {
    return <LoadingSkeleton />;
  }

  return (
    <div className="min-h-dvh bg-gradient-to-b from-zinc-50 via-white to-zinc-50 text-zinc-900 dark:from-zinc-950 dark:via-black dark:to-zinc-950 dark:text-zinc-100">
      <div className="mx-auto max-w-6xl px-6 py-10">
        {/* Header with improved typography */}
        <header className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-zinc-900 via-zinc-700 to-zinc-900 dark:from-zinc-100 dark:via-zinc-300 dark:to-zinc-100 bg-clip-text text-transparent">
              Living Cost Explorer
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
              Compare official inflation indices and real-world prices across cities from Jan 2015 to latest.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge variant="blue">Jan 2015 - latest</Badge>
              <Badge variant="green">Observed: market data</Badge>
              <Badge variant="blue">Official: gov/IO</Badge>
              <Badge variant="amber">Estimated: derived</Badge>
            </div>
            <div className="mt-4 max-w-xl">
              <MethodologyInfo />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            <Badge variant="zinc">
              Generated{" "}
              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                {new Date(dataset.generatedAt).toLocaleString()}
              </span>
            </Badge>
          </div>
        </header>

        <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
          {/* Sidebar with gradient border and inner shadow */}
          <aside className="relative rounded-2xl p-[1px] bg-gradient-to-b from-zinc-200 via-zinc-100 to-zinc-200 dark:from-zinc-700 dark:via-zinc-800 dark:to-zinc-700 lg:sticky lg:top-6 lg:self-start shadow-lg">
            <div className="rounded-[15px] bg-white/95 dark:bg-zinc-900/95 p-5 backdrop-blur-sm shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]">
              <div className="flex items-baseline justify-between gap-3">
                <div className="text-sm font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">Filters</div>
                <button
                  type="button"
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-zinc-600 transition-all duration-200 hover:bg-zinc-100 hover:text-zinc-900 hover:scale-105 active:scale-95 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
                  onClick={() => {
                    setSelectedLocationIds(dataset.locations.map((l) => l.id));
                    setSelectedItemId("housing_rent");
                    setCurrencyView("USD");
                    setMethodFilter({ observed: true, estimated: true, official: true });
                    setComparisonMode(false);
                    setBaseDate("2015-01");
                    setCompareDate(availableDates[availableDates.length - 1] || "2024-12");
                  }}
                >
                  Reset
                </button>
              </div>

              {/* Divider */}
              <div className="my-4 h-px bg-gradient-to-r from-transparent via-zinc-200 to-transparent dark:via-zinc-700" />

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Data Category</div>
                <select
                  className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-sm font-medium shadow-sm outline-none ring-0 transition-all duration-200 focus:border-zinc-400 focus:ring-4 focus:ring-zinc-200/50 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:focus:border-zinc-500 dark:focus:ring-zinc-700/50 dark:hover:border-zinc-600"
                  value={currentItem.id}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                >
                  {itemsByAspect.map((group) => (
                  <optgroup key={group.aspect} label={group.aspect}>
                    {group.items.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
                </select>

                {/* Current category display with icon */}
                <div className="mt-3 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  {(() => {
                    const Icon = getCategoryIcon(currentItem.aspect);
                    return <Icon />;
                  })()}
                  <span className="font-medium">{currentItem.aspect}</span>
                </div>
              </div>

              {currentItem.kind === "price" ? (
                <div className="mt-5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Currency</div>
                  <div className="mt-2 inline-flex rounded-full bg-zinc-100 p-1 dark:bg-zinc-800">
                    {(["USD", "LOCAL"] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setCurrencyView(v)}
                        className={[
                          "rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200",
                          currencyView === v
                            ? "bg-zinc-900 text-white shadow-md transform scale-105 dark:bg-zinc-100 dark:text-black"
                            : "text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-700/50 dark:hover:text-white",
                        ].join(" ")}
                      >
                        {v === "USD" ? "USD" : "Local"}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                    USD uses historical FX; Local uses each city&apos;s native currency.
                  </p>
                </div>
              ) : null}

              {/* Divider */}
              <div className="my-5 h-px bg-gradient-to-r from-transparent via-zinc-200 to-transparent dark:via-zinc-700" />

              {/* View Mode Toggle */}
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">View Mode</div>
                <div className="mt-2 inline-flex rounded-full bg-zinc-100 p-1 dark:bg-zinc-800">
                  <button
                    type="button"
                    onClick={() => setComparisonMode(false)}
                    className={[
                      "rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200",
                      !comparisonMode
                        ? "bg-zinc-900 text-white shadow-md dark:bg-zinc-100 dark:text-black"
                        : "text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-700/50 dark:hover:text-white",
                    ].join(" ")}
                  >
                    Time Series
                  </button>
                  <button
                    type="button"
                    onClick={() => setComparisonMode(true)}
                    className={[
                      "rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200",
                      comparisonMode
                        ? "bg-zinc-900 text-white shadow-md dark:bg-zinc-100 dark:text-black"
                        : "text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-700/50 dark:hover:text-white",
                    ].join(" ")}
                  >
                    Compare Dates
                  </button>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {comparisonMode
                    ? "Compare values between two specific dates."
                    : "View historical trends over time."}
                </p>
              </div>

              {/* Date Pickers (shown in comparison mode) */}
              {comparisonMode && (
                <>
                  <div className="mt-4">
                    <DatePicker
                      label="Base Date"
                      value={baseDate}
                      onChange={setBaseDate}
                      availableDates={availableDates}
                    />
                  </div>
                  <div className="mt-3">
                    <DatePicker
                      label="Compare Date"
                      value={compareDate}
                      onChange={setCompareDate}
                      availableDates={availableDates}
                    />
                  </div>
                </>
              )}

              {/* Divider */}
              <div className="my-5 h-px bg-gradient-to-r from-transparent via-zinc-200 to-transparent dark:via-zinc-700" />

              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Locations</div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="rounded-lg px-2 py-1 text-xs font-semibold text-zinc-600 transition-all duration-200 hover:bg-zinc-100 hover:text-zinc-900 hover:scale-105 active:scale-95 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
                      onClick={() => setSelectedLocationIds(dataset.locations.map((l) => l.id))}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      className="rounded-lg px-2 py-1 text-xs font-semibold text-zinc-600 transition-all duration-200 hover:bg-zinc-100 hover:text-zinc-900 hover:scale-105 active:scale-95 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
                      onClick={() => setSelectedLocationIds([])}
                    >
                      None
                    </button>
                  </div>
                </div>
                <div
                  role="group"
                  aria-label="Select locations to compare"
                  className="mt-3 max-h-[280px] space-y-1 overflow-auto pr-1 scrollbar-thin scrollbar-thumb-zinc-300 dark:scrollbar-thumb-zinc-600"
                >
                  {dataset.locations.map((l) => (
                    <label
                      key={l.id}
                      className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm transition-all duration-200 hover:bg-zinc-100 hover:scale-[1.02] dark:hover:bg-zinc-800 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-500 has-[:focus-visible]:ring-offset-1"
                    >
                      <input
                        type="checkbox"
                        aria-label={`Include ${l.label} in comparison`}
                        className="peer h-4 w-4 rounded border-zinc-300 accent-zinc-900 transition-transform duration-200 checked:scale-110 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:border-zinc-600 dark:accent-zinc-100"
                        checked={locationIds.includes(l.id)}
                        onChange={(e) => {
                          setSelectedLocationIds((prev) => {
                            if (e.target.checked) return uniq([...prev, l.id]);
                            return prev.filter((id) => id !== l.id);
                          });
                        }}
                      />
                      <span className="font-medium text-zinc-700 peer-checked:text-zinc-900 dark:text-zinc-300 dark:peer-checked:text-zinc-100">{l.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Divider */}
              <div className="my-5 h-px bg-gradient-to-r from-transparent via-zinc-200 to-transparent dark:via-zinc-700" />

              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Series Types</div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="rounded-lg px-2 py-1 text-xs font-semibold text-zinc-600 transition-all duration-200 hover:bg-zinc-100 hover:text-zinc-900 hover:scale-105 active:scale-95 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
                      onClick={() => setMethodFilter({ observed: true, estimated: true, official: true })}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      className="rounded-lg px-2 py-1 text-xs font-semibold text-zinc-600 transition-all duration-200 hover:bg-zinc-100 hover:text-zinc-900 hover:scale-105 active:scale-95 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
                      onClick={() => setMethodFilter({ observed: false, estimated: false, official: false })}
                    >
                      None
                    </button>
                  </div>
                </div>
                <div role="group" aria-label="Filter by data source type" className="mt-3 space-y-1">
                  {(["observed", "estimated", "official"] as const).map((m) => (
                    <label
                      key={m}
                      className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm transition-all duration-200 hover:bg-zinc-100 hover:scale-[1.02] dark:hover:bg-zinc-800 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-500 has-[:focus-visible]:ring-offset-1"
                    >
                      <input
                        type="checkbox"
                        aria-label={`Show ${m} data series`}
                        className="peer h-4 w-4 rounded border-zinc-300 accent-zinc-900 transition-transform duration-200 checked:scale-110 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:border-zinc-600 dark:accent-zinc-100"
                        checked={methodFilter[m] ?? false}
                        onChange={(e) => setMethodFilter((prev) => ({ ...prev, [m]: e.target.checked }))}
                      />
                      <span className="capitalize font-medium text-zinc-700 peer-checked:text-zinc-900 dark:text-zinc-300 dark:peer-checked:text-zinc-100">{m}</span>
                    </label>
                  ))}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  Chart lines use dash patterns to distinguish methods.
                </p>
              </div>
            </div>
          </aside>

          {/* Main content section with card animations */}
          <section className="space-y-6">
            {comparisonMode ? (
              <>
                <ComparisonInsightCards
                  data={comparisonData}
                  baseDate={baseDate}
                  compareDate={compareDate}
                />
                <div className="transition-all duration-300 hover:shadow-xl rounded-2xl">
                  <ComparisonChart
                    data={comparisonData}
                    baseDate={baseDate}
                    compareDate={compareDate}
                    yUnit={yUnit}
                    emptyMessage={emptyMessage}
                  />
                </div>
                <div className="transition-all duration-300 hover:shadow-xl rounded-2xl">
                  <ComparisonTable rows={comparisonRows} />
                </div>
              </>
            ) : (
              <>
                <InsightCards dataset={dataset} selectedItemId={currentItem.id} locationIds={locationIds} />
                <PurchasingPowerCard dataset={dataset} selectedItemId={currentItem.id} locationIds={locationIds} />
                <div className="transition-all duration-300 hover:shadow-xl rounded-2xl">
                  <SeriesChart series={chartSeries} yUnit={yUnit} emptyMessage={emptyMessage} />
                </div>
                <div className="transition-all duration-300 hover:shadow-xl rounded-2xl">
                  <SeriesTable rows={tableRows} />
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
