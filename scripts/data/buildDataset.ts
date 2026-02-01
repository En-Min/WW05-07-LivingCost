import type { Dataset } from "../../src/lib/living-cost/schema";

export async function buildDataset(options: { mode: "fixtures" | "live" }): Promise<Dataset> {
  if (options.mode === "fixtures") return buildFixtureDataset();

  throw new Error("Live mode not implemented yet");
}

function buildFixtureDataset(): Dataset {
  const accessedAt = new Date().toISOString();

  const locations: Dataset["locations"] = [
    { id: "us_palo_alto", label: "US • Palo Alto, CA", country: "US", currency: "USD" },
    { id: "us_new_york", label: "US • New York, NY", country: "US", currency: "USD" },
    { id: "us_portland", label: "US • Portland, OR", country: "US", currency: "USD" },
    { id: "nl_amsterdam", label: "Netherlands • Amsterdam", country: "NL", currency: "EUR" },
    { id: "tw_taipei", label: "Taiwan • Taipei", country: "TW", currency: "TWD" },
    { id: "jp_tokyo", label: "Japan • Tokyo", country: "JP", currency: "JPY" },
  ];

  const items: Dataset["items"] = [
    { id: "cpi_all", label: "Consumer Price Index (All items)", aspect: "Inflation", kind: "index", unit: "index (2015=100)" },
    { id: "housing_buy", label: "Home value (typical)", aspect: "Housing", kind: "price", unit: "currency" },
    { id: "housing_rent", label: "Rent (typical, monthly)", aspect: "Housing", kind: "price", unit: "currency/month" },
  ];

  const sources: Dataset["sources"] = [
    { id: "fred", name: "FRED (Federal Reserve Bank of St. Louis)", url: "https://fred.stlouisfed.org/", accessedAt },
    { id: "zillow", name: "Zillow Research (public CSVs)", url: "https://www.zillow.com/research/data/", accessedAt },
    { id: "imf", name: "IMF DataMapper API", url: "https://www.imf.org/external/datamapper/api/", accessedAt },
  ];

  const monthlyCpiPoints = [
    { date: "2015-01", index: 100, yoyPct: null },
    { date: "2015-02", index: 101, yoyPct: null },
  ] as const;

  const yearlyTwPoints = [
    { date: "2015", index: 100, yoyPct: null },
    { date: "2016", index: 101.4, yoyPct: 1.4 },
  ] as const;

  const series: Dataset["series"] = [
    ...locations.map((l) =>
      l.id === "tw_taipei"
        ? ({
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
          } as const)
        : ({
            id: `${l.id}__cpi_all`,
            kind: "index",
            locationId: l.id,
            itemId: "cpi_all",
            method: "official",
            currency: null,
            unit: "index (2015=100)",
            coverage: l.country === "US" ? "country" : "country",
            sourceIds: ["fred"],
            points: [...monthlyCpiPoints],
          } as const),
    ),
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
