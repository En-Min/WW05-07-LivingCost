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

// Item categories aligned with user requirements
export const ITEMS = [
  // Inflation (overall)
  { id: "cpi_all", label: "Consumer Price Index (All items)", aspect: "Inflation", kind: "index", unit: "index (2015=100)" },

  // Food
  { id: "food_all", label: "Food & Beverages", aspect: "Food", kind: "index", unit: "index (2015=100)" },
  { id: "food_meat", label: "Meat", aspect: "Food", kind: "index", unit: "index (2015=100)" },
  { id: "food_vegetables", label: "Vegetables", aspect: "Food", kind: "index", unit: "index (2015=100)" },

  // Housing
  { id: "housing_buy", label: "Home value (typical)", aspect: "Housing", kind: "price", unit: "currency" },
  { id: "housing_rent", label: "Rent (typical, monthly)", aspect: "Housing", kind: "price", unit: "currency/month" },
  { id: "housing_index", label: "Housing Price Index", aspect: "Housing", kind: "index", unit: "index (2015=100)" },

  // Transportation
  { id: "transport_all", label: "Transportation", aspect: "Transportation", kind: "index", unit: "index (2015=100)" },
  { id: "transport_fuel", label: "Motor Fuel (Gas)", aspect: "Transportation", kind: "index", unit: "index (2015=100)" },
  { id: "transport_vehicles", label: "New & Used Vehicles", aspect: "Transportation", kind: "index", unit: "index (2015=100)" },
  { id: "transport_public", label: "Public Transportation", aspect: "Transportation", kind: "index", unit: "index (2015=100)" },

  // Others
  { id: "apparel", label: "Apparel (Clothing)", aspect: "Others", kind: "index", unit: "index (2015=100)" },
  { id: "utilities", label: "Utilities (Electricity, Gas, Water)", aspect: "Others", kind: "index", unit: "index (2015=100)" },
  { id: "electronics", label: "Electronics & Appliances", aspect: "Others", kind: "index", unit: "index (2015=100)" },
] as const;

export const SOURCES = {
  fred: { id: "fred", name: "FRED (Federal Reserve Bank of St. Louis)", url: "https://fred.stlouisfed.org/" },
  zillow: { id: "zillow", name: "Zillow Research (public CSVs)", url: "https://files.zillowstatic.com/research/public_csvs/" },
  imf: { id: "imf", name: "IMF DataMapper API", url: "https://www.imf.org/external/datamapper/api/" },
  oecd: { id: "oecd", name: "OECD Statistics", url: "https://stats.oecd.org/" },
} as const;

// FRED CPI component series by country
// Series IDs from: https://fred.stlouisfed.org/tags/series?t=cpi
export const FRED_SERIES = {
  // Overall CPI (OECD standardized, 2015=100)
  cpi: {
    US: "USACPIALLMINMEI",
    NL: "NLDCPIALLMINMEI",
    JP: "JPNCPIALLMINMEI",
  },

  // === US-specific CPI components (Bureau of Labor Statistics) ===
  us: {
    food: "CPIFABSL",           // Food and Beverages
    food_meat: "CUSR0000SAF112",  // Meats, poultry, fish, and eggs
    food_vegetables: "CUSR0000SAF113", // Fruits and vegetables
    apparel: "CPIAPPSL",        // Apparel
    transport: "CPITRNSL",      // Transportation
    transport_fuel: "CUSR0000SETB01", // Motor fuel
    transport_vehicles: "CUSR0000SETA", // New and used motor vehicles
    transport_public: "CUSR0000SETG", // Public transportation
    utilities: "CUSR0000SAH2",  // Fuels and utilities
    housing: "CPIHOSSL",        // Housing
    electronics: "CUSR0000SEEE", // Information technology, hardware and services
  },

  // === Netherlands HICP components (Eurostat via FRED) ===
  nl: {
    food: "CP0110NLM086NEST",       // Food
    food_meat: "CP0112NLM086NEST",  // Meat
    food_vegetables: "CP0117NLM086NEST", // Vegetables
    transport: "CP0700NLM086NEST",  // Transport
    transport_fuel: "CP0722NLM086NEST", // Fuels and lubricants
    transport_public: "CP0730NLM086NEST", // Transport services
    housing_rent: "CP0410NLM086NEST", // Actual rentals
    apparel: "CP0300NLM086NEST",    // Clothing and footwear
    utilities: "CP0450NLM086NEST",  // Electricity, gas, other fuels
  },

  // === Japan CPI components (OECD via FRED) ===
  // Note: Japan component data is limited on FRED
  jp: {
    housing: "JPNCPIHOUMINMEI",  // Housing (monthly, ends 2018)
  },

  // FX rates for currency conversion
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

// Helper type for item IDs
export type ItemId = (typeof ITEMS)[number]["id"];
