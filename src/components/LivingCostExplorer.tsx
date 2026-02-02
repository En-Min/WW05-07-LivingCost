"use client";

import { useEffect, useMemo, useState } from "react";

import { DatasetSchema, type Dataset } from "@/lib/living-cost/schema";
import { SeriesChart, type ChartSeries } from "./SeriesChart";
import { SeriesTable, type TableRow } from "./SeriesTable";

type CurrencyView = "USD" | "LOCAL";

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
        return { key: s.id, label, points };
      }

      const points = s.points.map((p) => ({ date: p.date, value: p.index }));
      return { key: s.id, label, points };
    });
  }, [dataset, filteredSeries, currencyView]);

  const tableRows = useMemo<TableRow[]>(() => {
    if (!dataset) return [];

    return filteredSeries.map((s) => {
      const location = byId(dataset.locations, s.locationId);
      const label = `${location?.label ?? s.locationId}`;

      if (s.kind === "price") {
        const points = [...s.points].sort((a, b) => a.date.localeCompare(b.date));
        const first = points[0];
        const last = points[points.length - 1];
        const latestValue = currencyView === "USD" ? last.valueUSD : last.valueLocal;
        const firstValue = currencyView === "USD" ? first.valueUSD : first.valueLocal;
        const changeSinceStartPct = firstValue === 0 ? null : ((latestValue / firstValue) - 1) * 100;

        return {
          seriesLabel: label,
          method: s.method,
          coverage: s.coverage,
          sourceIds: s.sourceIds,
          latestDate: last.date,
          latestValue,
          changeSinceStartPct,
        };
      }

      const points = [...s.points].sort((a, b) => a.date.localeCompare(b.date));
      const first = points[0];
      const last = points[points.length - 1];
      const changeSinceStartPct = first.index === 0 ? null : ((last.index / first.index) - 1) * 100;

      return {
        seriesLabel: label,
        method: s.method,
        coverage: s.coverage,
        sourceIds: s.sourceIds,
        latestDate: last.date,
        latestValue: last.index,
        changeSinceStartPct,
        latestYoYPct: last.yoyPct,
      };
    });
  }, [dataset, filteredSeries, currencyView]);

  const yUnit = useMemo(() => {
    if (!dataset || !currentItem) return undefined;
    if (currentItem.kind === "index") return currentItem.unit;
    return currencyView === "USD" ? "USD" : "Local currency";
  }, [dataset, currentItem, currencyView]);

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-12">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Living Cost Explorer</h1>
        <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-800 dark:text-red-200">
          {error}
        </p>
      </div>
    );
  }

  if (!dataset || !currentItem) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-12">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Living Cost Explorer</h1>
        <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">Loading dataset…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-100">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight">Living Cost Explorer</h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Jan 2015 → latest. Default view is USD; observed housing is currently US-only. Dataset generated{" "}
            <span className="font-medium text-zinc-800 dark:text-zinc-200">{new Date(dataset.generatedAt).toLocaleString()}</span>.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <aside className="rounded-xl border border-black/10 bg-white p-4 dark:border-white/15 dark:bg-black">
            <div className="text-sm font-semibold">Filters</div>

            <div className="mt-4">
              <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Item</div>
              <select
                className="mt-1 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-black"
                value={currentItem.id}
                onChange={(e) => setSelectedItemId(e.target.value)}
              >
                {dataset.items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.aspect} • {i.label}
                  </option>
                ))}
              </select>
            </div>

            {currentItem.kind === "price" ? (
              <div className="mt-4">
                <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Currency</div>
                <div className="mt-1 flex gap-2">
                  {(["USD", "LOCAL"] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setCurrencyView(v)}
                      className={[
                        "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                        currencyView === v
                          ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black"
                          : "bg-black/5 text-zinc-800 hover:bg-black/10 dark:bg-white/10 dark:text-zinc-200 dark:hover:bg-white/15",
                      ].join(" ")}
                    >
                      {v === "USD" ? "USD (historical FX)" : "Local"}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-4">
              <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Locations</div>
              <div className="mt-2 space-y-2">
                {dataset.locations.map((l) => (
                  <label key={l.id} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4"
                      checked={locationIds.includes(l.id)}
                      onChange={(e) => {
                        setSelectedLocationIds((prev) => {
                          if (e.target.checked) return uniq([...prev, l.id]);
                          return prev.filter((id) => id !== l.id);
                        });
                      }}
                    />
                    <span>{l.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Series Types</div>
              <div className="mt-2 space-y-2">
                {(["observed", "estimated", "official"] as const).map((m) => (
                  <label key={m} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4"
                      checked={methodFilter[m] ?? false}
                      onChange={(e) => setMethodFilter((prev) => ({ ...prev, [m]: e.target.checked }))}
                    />
                    <span className="capitalize">{m}</span>
                  </label>
                ))}
              </div>
            </div>
          </aside>

          <section className="space-y-6">
            <SeriesChart series={chartSeries} yUnit={yUnit} />
            <SeriesTable rows={tableRows} valueUnit={currentItem.kind === "price" ? (currencyView === "USD" ? "USD" : "") : ""} />
          </section>
        </div>
      </div>
    </div>
  );
}

