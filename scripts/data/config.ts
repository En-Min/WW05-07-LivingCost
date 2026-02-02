import type { FxQuote } from "../../src/lib/living-cost/fx";
import type { YearMonth } from "../../src/lib/living-cost/date";

export const START_YEAR_MONTH: YearMonth = "2015-01";

export const LOCATIONS = [
  { id: "us_palo_alto", label: "US • Palo Alto, CA", country: "US", currency: "USD" },
  { id: "us_new_york", label: "US • New York, NY", country: "US", currency: "USD" },
  { id: "us_portland", label: "US • Portland, OR", country: "US", currency: "USD" },
  { id: "nl_amsterdam", label: "Netherlands • Amsterdam", country: "NL", currency: "EUR" },
  { id: "tw_taipei", label: "Taiwan • Taipei", country: "TW", currency: "TWD" },
  { id: "jp_tokyo", label: "Japan • Tokyo", country: "JP", currency: "JPY" },
] as const;

export const ITEMS = [
  { id: "cpi_all", label: "Consumer Price Index (All items)", aspect: "Inflation", kind: "index", unit: "index (2015=100)" },
  { id: "housing_buy", label: "Home value (typical)", aspect: "Housing", kind: "price", unit: "currency" },
  { id: "housing_rent", label: "Rent (typical, monthly)", aspect: "Housing", kind: "price", unit: "currency/month" },
] as const;

export const SOURCES = {
  fred: { id: "fred", name: "FRED (Federal Reserve Bank of St. Louis)", url: "https://fred.stlouisfed.org/" },
  zillow: { id: "zillow", name: "Zillow Research (public CSVs)", url: "https://files.zillowstatic.com/research/public_csvs/" },
  imf: { id: "imf", name: "IMF DataMapper API", url: "https://www.imf.org/external/datamapper/api/" },
} as const;

export const FRED_SERIES = {
  cpi: {
    US: "USACPIALLMINMEI",
    NL: "NLDCPIALLMINMEI",
    JP: "JPNCPIALLMINMEI",
  },
  fx: {
    EUR: { id: "DEXUSEU", quote: "USD_PER_LOCAL" as FxQuote },
    JPY: { id: "DEXJPUS", quote: "LOCAL_PER_USD" as FxQuote },
    TWD: { id: "DEXTAUS", quote: "LOCAL_PER_USD" as FxQuote },
  },
} as const;

export const ZILLOW = {
  zhviCityUrl:
    "https://files.zillowstatic.com/research/public_csvs/zhvi/City_zhvi_uc_sfrcondo_tier_0.33_0.67_sm_sa_month.csv",
  zoriCityUrl: "https://files.zillowstatic.com/research/public_csvs/zori/City_zori_uc_sfrcondomfr_sm_sa_month.csv",
  cities: {
    us_palo_alto: { city: "Palo Alto", state: "CA" },
    us_new_york: { city: "New York", state: "NY" },
    us_portland: { city: "Portland", state: "OR" },
  },
} as const;

