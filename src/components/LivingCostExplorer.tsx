"use client";

import { useEffect, useMemo, useState } from "react";

import { DatasetSchema, type Dataset } from "@/lib/living-cost/schema";
import { Badge } from "@/components/ui/Badge";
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
    <div className="min-h-dvh bg-gradient-to-b from-zinc-50 via-white to-zinc-50 text-zinc-900 dark:from-zinc-950 dark:via-black dark:to-zinc-950 dark:text-zinc-100">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Living Cost Explorer</h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
              Compare official inflation indices and real-world prices across cities from Jan 2015 → latest.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge variant="blue">Jan 2015 → latest</Badge>
              <Badge variant="green">Observed: market data</Badge>
              <Badge variant="blue">Official: gov/IO</Badge>
              <Badge variant="amber">Estimated: derived</Badge>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            <Badge variant="zinc">
              Generated{" "}
              <span className="font-medium text-zinc-800 dark:text-zinc-200">
                {new Date(dataset.generatedAt).toLocaleString()}
              </span>
            </Badge>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <aside className="rounded-2xl border border-black/10 bg-white/80 p-4 shadow-sm backdrop-blur dark:border-white/15 dark:bg-black/40 lg:sticky lg:top-6 lg:self-start">
            <div className="flex items-baseline justify-between gap-3">
              <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Filters</div>
              <button
                type="button"
                className="rounded-md px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-black/5 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
                onClick={() => {
                  setSelectedLocationIds(dataset.locations.map((l) => l.id));
                  setSelectedItemId("housing_rent");
                  setCurrencyView("USD");
                  setMethodFilter({ observed: true, estimated: true, official: true });
                }}
              >
                Reset
              </button>
            </div>

            <div className="mt-4">
              <div className="text-xs font-medium tracking-wide text-zinc-600 dark:text-zinc-400">Item</div>
              <select
                className="mt-1 w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-sm shadow-sm outline-none ring-0 transition focus:border-black/20 focus:ring-4 focus:ring-black/5 dark:border-white/15 dark:bg-black/40 dark:focus:border-white/25 dark:focus:ring-white/10"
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
            </div>

            {currentItem.kind === "price" ? (
              <div className="mt-4">
                <div className="text-xs font-medium tracking-wide text-zinc-600 dark:text-zinc-400">Currency</div>
                <div className="mt-1 inline-flex rounded-full bg-black/5 p-1 dark:bg-white/10">
                  {(["USD", "LOCAL"] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setCurrencyView(v)}
                      className={[
                        "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                        currencyView === v
                          ? "bg-zinc-900 text-white shadow-sm dark:bg-zinc-100 dark:text-black"
                          : "text-zinc-800 hover:bg-black/10 dark:text-zinc-200 dark:hover:bg-white/15",
                      ].join(" ")}
                    >
                      {v === "USD" ? "USD" : "Local"}
                    </button>
                  ))}
                </div>
                <div className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                  USD uses historical FX; Local uses each city’s native currency.
                </div>
              </div>
            ) : null}

            <div className="mt-4">
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-xs font-medium tracking-wide text-zinc-600 dark:text-zinc-400">Locations</div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    className="rounded-md px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-black/5 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
                    onClick={() => setSelectedLocationIds(dataset.locations.map((l) => l.id))}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    className="rounded-md px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-black/5 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
                    onClick={() => setSelectedLocationIds([])}
                  >
                    None
                  </button>
                </div>
              </div>
              <div className="mt-2 max-h-[280px] space-y-1 overflow-auto pr-1">
                {dataset.locations.map((l) => (
                  <label
                    key={l.id}
                    className="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1 text-sm hover:bg-black/[0.03] dark:hover:bg-white/[0.06]"
                  >
                    <input
                      type="checkbox"
                      className="peer h-4 w-4 accent-zinc-900 dark:accent-zinc-100"
                      checked={locationIds.includes(l.id)}
                      onChange={(e) => {
                        setSelectedLocationIds((prev) => {
                          if (e.target.checked) return uniq([...prev, l.id]);
                          return prev.filter((id) => id !== l.id);
                        });
                      }}
                    />
                    <span className="peer-checked:font-medium">{l.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-baseline justify-between gap-2">
                <div className="text-xs font-medium tracking-wide text-zinc-600 dark:text-zinc-400">Series Types</div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    className="rounded-md px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-black/5 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
                    onClick={() => setMethodFilter({ observed: true, estimated: true, official: true })}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    className="rounded-md px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-black/5 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
                    onClick={() => setMethodFilter({ observed: false, estimated: false, official: false })}
                  >
                    None
                  </button>
                </div>
              </div>
              <div className="mt-2 space-y-1">
                {(["observed", "estimated", "official"] as const).map((m) => (
                  <label
                    key={m}
                    className="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1 text-sm hover:bg-black/[0.03] dark:hover:bg-white/[0.06]"
                  >
                    <input
                      type="checkbox"
                      className="peer h-4 w-4 accent-zinc-900 dark:accent-zinc-100"
                      checked={methodFilter[m] ?? false}
                      onChange={(e) => setMethodFilter((prev) => ({ ...prev, [m]: e.target.checked }))}
                    />
                    <span className="capitalize peer-checked:font-medium">{m}</span>
                  </label>
                ))}
              </div>
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                Chart lines use dash patterns to distinguish methods.
              </p>
            </div>
          </aside>

          <section className="space-y-6">
            <SeriesChart series={chartSeries} yUnit={yUnit} />
            <SeriesTable rows={tableRows} />
          </section>
        </div>
      </div>
    </div>
  );
}
