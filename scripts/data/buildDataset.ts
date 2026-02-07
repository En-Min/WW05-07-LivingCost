import path from "node:path";

import type { YearMonth } from "../../src/lib/living-cost/date";
import { computeYoY, normalizeIndex } from "../../src/lib/living-cost/math";
import { parseFredGraphCsv } from "../../src/lib/living-cost/fred";
import type { Dataset } from "../../src/lib/living-cost/schema";
import { fetchTextCached, downloadFileCached } from "./cache";
import { FRED_SERIES, ITEMS, LOCATIONS, SOURCES, START_YEAR_MONTH, ZILLOW } from "./config";
import { extractZillowCitySeriesFromFile } from "./zillow";

// Date can be YearMonth (2015-01) or Year (2015) for annual data
type IndexPoint = { date: string; index: number; yoyPct: number | null };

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

  const monthlyCpiPoints: IndexPoint[] = [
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
    { ...SOURCES.oecd, accessedAt },
  ];

  const series: Dataset["series"] = [];

  // === Fetch Overall CPI for all countries ===
  console.log("Fetching overall CPI indices...");
  const [usCpi, nlCpi, jpCpi, twCpi] = await Promise.all([
    fetchFredCpiIndex(FRED_SERIES.cpi.US),
    fetchFredCpiIndex(FRED_SERIES.cpi.NL),
    fetchFredCpiIndex(FRED_SERIES.cpi.JP),
    fetchImfTaiwanAnnualCpiIndex(),
  ]);

  for (const location of locations) {
    if (location.id === "tw_taipei") {
      series.push(makeIndexSeries(location.id, "cpi_all", "imf", "country", twCpi));
      continue;
    }

    const cpiPoints = location.country === "NL" ? nlCpi : location.country === "JP" ? jpCpi : usCpi;
    series.push(makeIndexSeries(location.id, "cpi_all", "fred", "country", cpiPoints));
  }

  // === Fetch US CPI component series ===
  console.log("Fetching US CPI components...");
  const usComponents = await fetchUsCpiComponents();

  for (const location of locations.filter((l) => l.country === "US")) {
    if (usComponents.food) series.push(makeIndexSeries(location.id, "food_all", "fred", "country", usComponents.food));
    if (usComponents.food_meat) series.push(makeIndexSeries(location.id, "food_meat", "fred", "country", usComponents.food_meat));
    if (usComponents.food_vegetables) series.push(makeIndexSeries(location.id, "food_vegetables", "fred", "country", usComponents.food_vegetables));
    if (usComponents.transport) series.push(makeIndexSeries(location.id, "transport_all", "fred", "country", usComponents.transport));
    if (usComponents.transport_fuel) series.push(makeIndexSeries(location.id, "transport_fuel", "fred", "country", usComponents.transport_fuel));
    if (usComponents.transport_vehicles) series.push(makeIndexSeries(location.id, "transport_vehicles", "fred", "country", usComponents.transport_vehicles));
    if (usComponents.transport_public) series.push(makeIndexSeries(location.id, "transport_public", "fred", "country", usComponents.transport_public));
    if (usComponents.apparel) series.push(makeIndexSeries(location.id, "apparel", "fred", "country", usComponents.apparel));
    if (usComponents.utilities) series.push(makeIndexSeries(location.id, "utilities", "fred", "country", usComponents.utilities));
    if (usComponents.housing) series.push(makeIndexSeries(location.id, "housing_index", "fred", "country", usComponents.housing));
    if (usComponents.electronics) series.push(makeIndexSeries(location.id, "electronics", "fred", "country", usComponents.electronics));
  }

  // === Fetch Netherlands HICP component series ===
  console.log("Fetching Netherlands HICP components...");
  const nlComponents = await fetchNlHicpComponents();

  for (const location of locations.filter((l) => l.country === "NL")) {
    if (nlComponents.food) series.push(makeIndexSeries(location.id, "food_all", "fred", "country", nlComponents.food));
    if (nlComponents.food_meat) series.push(makeIndexSeries(location.id, "food_meat", "fred", "country", nlComponents.food_meat));
    if (nlComponents.food_vegetables) series.push(makeIndexSeries(location.id, "food_vegetables", "fred", "country", nlComponents.food_vegetables));
    if (nlComponents.transport) series.push(makeIndexSeries(location.id, "transport_all", "fred", "country", nlComponents.transport));
    if (nlComponents.transport_fuel) series.push(makeIndexSeries(location.id, "transport_fuel", "fred", "country", nlComponents.transport_fuel));
    if (nlComponents.transport_public) series.push(makeIndexSeries(location.id, "transport_public", "fred", "country", nlComponents.transport_public));
    if (nlComponents.housing_rent) series.push(makeIndexSeries(location.id, "housing_index", "fred", "country", nlComponents.housing_rent));
    if (nlComponents.apparel) series.push(makeIndexSeries(location.id, "apparel", "fred", "country", nlComponents.apparel));
    if (nlComponents.utilities) series.push(makeIndexSeries(location.id, "utilities", "fred", "country", nlComponents.utilities));
  }

  // === Fetch Japan CPI component series ===
  console.log("Fetching Japan CPI components...");
  const jpComponents = await fetchJpCpiComponents();

  for (const location of locations.filter((l) => l.country === "JP")) {
    if (jpComponents.housing) series.push(makeIndexSeries(location.id, "housing_index", "fred", "country", jpComponents.housing));
  }

  // === Fetch US housing prices from Zillow ===
  console.log("Fetching Zillow housing data...");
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

  console.log(`Built dataset with ${series.length} series.`);

  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    locations,
    items,
    series,
    sources,
  };
}

function makeIndexSeries(
  locationId: string,
  itemId: string,
  sourceId: string,
  coverage: string,
  points: IndexPoint[]
): Dataset["series"][number] {
  return {
    id: `${locationId}__${itemId}`,
    kind: "index",
    locationId,
    itemId,
    method: "official",
    currency: null,
    unit: "index (2015=100)",
    coverage,
    sourceIds: [sourceId],
    points,
  };
}

function cachePathForUrl(url: string): string {
  const filename = new URL(url).pathname.split("/").pop() ?? "download";
  return path.join(process.cwd(), "data-cache", filename);
}

async function fetchFredCpiIndex(seriesId: string): Promise<IndexPoint[]> {
  const url = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${seriesId}`;
  const cacheFilePath = path.join(process.cwd(), "data-cache", "fred", `${seriesId}.csv`);
  const csv = await fetchTextCached({ url, cacheFilePath });

  const rows = parseFredGraphCsv(csv);
  const points: Array<{ date: YearMonth; value: number }> = rows
    .filter((r) => r.value !== null)
    .map((r) => ({ date: r.date.slice(0, 7) as YearMonth, value: r.value! }))
    .filter((p) => p.date >= START_YEAR_MONTH);

  // Normalize to 2015-01 = 100 (or earliest available date)
  const baseDate = points.find((p) => p.date === "2015-01")?.date ?? points[0]?.date;
  if (!baseDate) {
    throw new Error(`No data points found for series ${seriesId}`);
  }
  const normalized = normalizeIndex(points, { baseDate, baseValue: 100 });
  const yoy = computeYoY(normalized);
  const yoyByDate = new Map(yoy.map((p) => [p.date, p.yoyPct] as const));

  return normalized.map((p) => {
    const yoyPct = yoyByDate.get(p.date);
    // Handle NaN/Infinity values
    const cleanYoyPct = yoyPct !== undefined && yoyPct !== null && Number.isFinite(yoyPct) ? Number(yoyPct.toFixed(2)) : null;
    return { date: p.date, index: Number(p.value.toFixed(2)), yoyPct: cleanYoyPct };
  });
}

async function fetchFredCpiIndexSafe(seriesId: string): Promise<IndexPoint[] | null> {
  try {
    return await fetchFredCpiIndex(seriesId);
  } catch (err) {
    console.warn(`Failed to fetch FRED series ${seriesId}: ${err instanceof Error ? err.message : "unknown"}`);
    return null;
  }
}

async function fetchUsCpiComponents() {
  const [
    food,
    food_meat,
    food_vegetables,
    transport,
    transport_fuel,
    transport_vehicles,
    transport_public,
    apparel,
    utilities,
    housing,
    electronics,
  ] = await Promise.all([
    fetchFredCpiIndexSafe(FRED_SERIES.us.food),
    fetchFredCpiIndexSafe(FRED_SERIES.us.food_meat),
    fetchFredCpiIndexSafe(FRED_SERIES.us.food_vegetables),
    fetchFredCpiIndexSafe(FRED_SERIES.us.transport),
    fetchFredCpiIndexSafe(FRED_SERIES.us.transport_fuel),
    fetchFredCpiIndexSafe(FRED_SERIES.us.transport_vehicles),
    fetchFredCpiIndexSafe(FRED_SERIES.us.transport_public),
    fetchFredCpiIndexSafe(FRED_SERIES.us.apparel),
    fetchFredCpiIndexSafe(FRED_SERIES.us.utilities),
    fetchFredCpiIndexSafe(FRED_SERIES.us.housing),
    fetchFredCpiIndexSafe(FRED_SERIES.us.electronics),
  ]);

  return { food, food_meat, food_vegetables, transport, transport_fuel, transport_vehicles, transport_public, apparel, utilities, housing, electronics };
}

async function fetchNlHicpComponents() {
  const [
    food,
    food_meat,
    food_vegetables,
    transport,
    transport_fuel,
    transport_public,
    housing_rent,
    apparel,
    utilities,
  ] = await Promise.all([
    fetchFredCpiIndexSafe(FRED_SERIES.nl.food),
    fetchFredCpiIndexSafe(FRED_SERIES.nl.food_meat),
    fetchFredCpiIndexSafe(FRED_SERIES.nl.food_vegetables),
    fetchFredCpiIndexSafe(FRED_SERIES.nl.transport),
    fetchFredCpiIndexSafe(FRED_SERIES.nl.transport_fuel),
    fetchFredCpiIndexSafe(FRED_SERIES.nl.transport_public),
    fetchFredCpiIndexSafe(FRED_SERIES.nl.housing_rent),
    fetchFredCpiIndexSafe(FRED_SERIES.nl.apparel),
    fetchFredCpiIndexSafe(FRED_SERIES.nl.utilities),
  ]);

  return { food, food_meat, food_vegetables, transport, transport_fuel, transport_public, housing_rent, apparel, utilities };
}

async function fetchJpCpiComponents() {
  const [housing] = await Promise.all([
    fetchFredCpiIndexSafe(FRED_SERIES.jp.housing),
  ]);

  return { housing };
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
    points.push({ date: key, index: Number(currentIndex.toFixed(2)), yoyPct: Number(inflation.toFixed(2)) });
  }

  return points;
}
