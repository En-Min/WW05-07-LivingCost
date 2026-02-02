import path from "node:path";

import type { YearMonth } from "../../src/lib/living-cost/date";
import { computeYoY } from "../../src/lib/living-cost/math";
import { parseFredGraphCsv } from "../../src/lib/living-cost/fred";
import type { Dataset } from "../../src/lib/living-cost/schema";
import { fetchTextCached, downloadFileCached } from "./cache";
import { FRED_SERIES, ITEMS, LOCATIONS, SOURCES, START_YEAR_MONTH, ZILLOW } from "./config";
import { extractZillowCitySeriesFromFile } from "./zillow";

export async function buildDataset(options: { mode: "fixtures" | "live" }): Promise<Dataset> {
  if (options.mode === "fixtures") return buildFixtureDataset();

  return buildLiveDataset();
}

function buildFixtureDataset(): Dataset {
  const accessedAt = new Date().toISOString();

  const locations: Dataset["locations"] = [...LOCATIONS];

  const items: Dataset["items"] = [...ITEMS];

  const sources: Dataset["sources"] = [
    { ...SOURCES.fred, accessedAt },
    { ...SOURCES.zillow, accessedAt },
    { ...SOURCES.imf, accessedAt },
  ];

  const monthlyCpiPoints: Array<{ date: YearMonth; index: number; yoyPct: number | null }> = [
    { date: "2015-01", index: 100, yoyPct: null },
    { date: "2015-02", index: 101, yoyPct: null },
  ];

  const yearlyTwPoints: Array<{ date: string; index: number; yoyPct: number | null }> = [
    { date: "2015", index: 100, yoyPct: null },
    { date: "2016", index: 101.4, yoyPct: 1.4 },
  ];

  const cpiSeries = locations.map((l): Dataset["series"][number] => {
    if (l.id === "tw_taipei") {
      return {
        id: `${l.id}__cpi_all`,
        kind: "index",
        locationId: l.id,
        itemId: "cpi_all",
        method: "official",
        currency: null,
        unit: "index (2015=100)",
        coverage: "country",
        sourceIds: ["imf"],
        points: [...yearlyTwPoints],
      };
    }

    return {
      id: `${l.id}__cpi_all`,
      kind: "index",
      locationId: l.id,
      itemId: "cpi_all",
      method: "official",
      currency: null,
      unit: "index (2015=100)",
      coverage: "country",
      sourceIds: ["fred"],
      points: [...monthlyCpiPoints],
    };
  });

  const series: Dataset["series"] = [
    ...cpiSeries,
    {
      id: "us_palo_alto__housing_buy__observed",
      kind: "price",
      locationId: "us_palo_alto",
      itemId: "housing_buy",
      method: "observed",
      currency: "USD",
      unit: "USD",
      coverage: "city",
      sourceIds: ["zillow"],
      points: [
        { date: "2015-01", valueLocal: 1000000, valueUSD: 1000000, fxToUSD: 1 },
        { date: "2015-02", valueLocal: 1010000, valueUSD: 1010000, fxToUSD: 1 },
      ],
    },
  ];

  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    locations,
    items,
    series,
    sources,
  };
}

async function buildLiveDataset(): Promise<Dataset> {
  const accessedAt = new Date().toISOString();

  const locations: Dataset["locations"] = [...LOCATIONS];
  const items: Dataset["items"] = [...ITEMS];
  const sources: Dataset["sources"] = [
    { ...SOURCES.fred, accessedAt },
    { ...SOURCES.zillow, accessedAt },
    { ...SOURCES.imf, accessedAt },
  ];

  const [usCpi, nlCpi, jpCpi, twCpi] = await Promise.all([
    fetchFredMonthlyCpiIndex(FRED_SERIES.cpi.US),
    fetchFredMonthlyCpiIndex(FRED_SERIES.cpi.NL),
    fetchFredMonthlyCpiIndex(FRED_SERIES.cpi.JP),
    fetchImfTaiwanAnnualCpiIndex(),
  ]);

  const series: Dataset["series"] = [];

  for (const location of locations) {
    if (location.id === "tw_taipei") {
      series.push({
        id: `${location.id}__cpi_all`,
        kind: "index",
        locationId: location.id,
        itemId: "cpi_all",
        method: "official",
        currency: null,
        unit: "index (2015=100)",
        coverage: "country",
        sourceIds: ["imf"],
        points: twCpi,
      });
      continue;
    }

    const cpiPoints = location.country === "NL" ? nlCpi : location.country === "JP" ? jpCpi : usCpi;
    series.push({
      id: `${location.id}__cpi_all`,
      kind: "index",
      locationId: location.id,
      itemId: "cpi_all",
      method: "official",
      currency: null,
      unit: "index (2015=100)",
      coverage: "country",
      sourceIds: ["fred"],
      points: cpiPoints,
    });
  }

  const zhviPath = await downloadFileCached({
    url: ZILLOW.zhviCityUrl,
    cacheFilePath: cachePathForUrl(ZILLOW.zhviCityUrl),
  });
  const zoriPath = await downloadFileCached({
    url: ZILLOW.zoriCityUrl,
    cacheFilePath: cachePathForUrl(ZILLOW.zoriCityUrl),
  });

  for (const [locationId, meta] of Object.entries(ZILLOW.cities)) {
    const homeValues = await extractZillowCitySeriesFromFile({
      filePath: zhviPath,
      city: meta.city,
      state: meta.state,
    });
    series.push({
      id: `${locationId}__housing_buy__observed`,
      kind: "price",
      locationId,
      itemId: "housing_buy",
      method: "observed",
      currency: "USD",
      unit: "USD",
      coverage: "city",
      sourceIds: ["zillow"],
      points: homeValues
        .filter((p) => p.date >= START_YEAR_MONTH)
        .map((p) => ({ date: p.date, valueLocal: p.value, valueUSD: p.value, fxToUSD: 1 })),
    });

    const rents = await extractZillowCitySeriesFromFile({
      filePath: zoriPath,
      city: meta.city,
      state: meta.state,
    });
    series.push({
      id: `${locationId}__housing_rent__observed`,
      kind: "price",
      locationId,
      itemId: "housing_rent",
      method: "observed",
      currency: "USD",
      unit: "USD/month",
      coverage: "city",
      sourceIds: ["zillow"],
      points: rents
        .filter((p) => p.date >= START_YEAR_MONTH)
        .map((p) => ({ date: p.date, valueLocal: p.value, valueUSD: p.value, fxToUSD: 1 })),
    });
  }

  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    locations,
    items,
    series,
    sources,
  };
}

function cachePathForUrl(url: string): string {
  const filename = new URL(url).pathname.split("/").pop() ?? "download";
  return path.join(process.cwd(), "data-cache", filename);
}

async function fetchFredMonthlyCpiIndex(seriesId: string): Promise<Array<{ date: YearMonth; index: number; yoyPct: number | null }>> {
  const url = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${seriesId}`;
  const cacheFilePath = path.join(process.cwd(), "data-cache", "fred", `${seriesId}.csv`);
  const csv = await fetchTextCached({ url, cacheFilePath });

  const rows = parseFredGraphCsv(csv);
  const points: Array<{ date: YearMonth; value: number }> = rows
    .filter((r) => r.value !== null)
    .map((r) => ({ date: r.date.slice(0, 7) as YearMonth, value: r.value! }))
    .filter((p) => p.date >= START_YEAR_MONTH);

  const yoy = computeYoY(points);
  const yoyByDate = new Map(yoy.map((p) => [p.date, p.yoyPct] as const));

  return points.map((p) => ({ date: p.date, index: p.value, yoyPct: yoyByDate.get(p.date) ?? null }));
}

async function fetchImfTaiwanAnnualCpiIndex(): Promise<Array<{ date: string; index: number; yoyPct: number | null }>> {
  const url = "https://www.imf.org/external/datamapper/api/v1/PCPIPCH/TWN";
  const cacheFilePath = path.join(process.cwd(), "data-cache", "imf", "PCPIPCH_TWN.json");
  const jsonText = await fetchTextCached({ url, cacheFilePath });

  const parsed = JSON.parse(jsonText) as {
    values?: { PCPIPCH?: { TWN?: Record<string, number> } };
  };

  const inflationByYear = parsed.values?.PCPIPCH?.TWN ?? {};
  const lastYear = new Date().getFullYear();

  const points: Array<{ date: string; index: number; yoyPct: number | null }> = [];
  let currentIndex = 100;
  points.push({ date: "2015", index: currentIndex, yoyPct: null });

  for (let year = 2016; year <= lastYear; year += 1) {
    const key = String(year);
    const inflation = inflationByYear[key];
    if (typeof inflation !== "number") continue;
    currentIndex *= 1 + inflation / 100;
    points.push({ date: key, index: Number(currentIndex.toFixed(6)), yoyPct: inflation });
  }

  return points;
}
