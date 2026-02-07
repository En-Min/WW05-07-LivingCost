# Living Cost Explorer

Compare living costs across selected cities/countries from **Jan 2015 → present** using:
- **Real prices** (where available) and
- **Official indices / inflation** (CPI/HICP-style), with transparent labeling (`observed` vs `estimated`).

**Default view:** USD (using historical FX when applicable).

## Current Coverage (v2)

**Locations:** Palo Alto (US), New York (US), Portland (US), Amsterdam (NL), Taipei (TW), Tokyo (JP)

**Items by Category:**

| Category | Item | US | NL | JP | TW |
|----------|------|----|----|----|----|
| **Inflation** | CPI (All items) | ✓ | ✓ | ✓ | ✓* |
| **Food** | Food & Beverages | ✓ | ✓ | — | — |
| | Meat | ✓ | ✓ | — | — |
| | Vegetables | ✓ | ✓ | — | — |
| **Housing** | Home value (actual $) | ✓ | — | — | — |
| | Rent (actual $) | ✓ | — | — | — |
| | Housing Price Index | ✓ | ✓ | ✓ | — |
| **Transport** | Transportation | ✓ | ✓ | — | — |
| | Motor Fuel (Gas) | ✓ | ✓ | — | — |
| | New & Used Vehicles | ✓ | — | — | — |
| | Public Transit | ✓ | ✓ | — | — |
| **Others** | Apparel | ✓ | ✓ | — | — |
| | Utilities | ✓ | ✓ | — | — |
| | Electronics | ✓ | — | — | — |

*Taiwan CPI is annual (from IMF), not monthly.

## Getting Started

Install dependencies:

```bash
npm install
```

Refresh the dataset (writes `public/data/v1.json`):

```bash
npm run data:refresh
```

Start the dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Data Sources
- **FRED (Federal Reserve Economic Data)**:
  - OECD CPI index series (US/NL/JP, monthly; normalized to 2015=100)
  - US BLS CPI component series (food, transport, housing, apparel, utilities)
  - Eurostat HICP component series for Netherlands
- **IMF DataMapper**: Taiwan inflation (annual; used to construct a 2015=100 index)
- **Zillow Research public CSVs**:
  - City ZHVI (home values)
  - City ZORI (rent)

Raw downloads are cached under `data-cache/` (gitignored). The first refresh may download large CSVs.

## Hybrid Refresh Endpoint (Self-Hosting)
There is an optional admin endpoint:
- `POST /api/admin/refresh`

It requires:
- env var `ADMIN_REFRESH_TOKEN`
- request header `Authorization: Bearer <token>`

Example:

```bash
ADMIN_REFRESH_TOKEN=devtoken npm run dev
curl -X POST \\
  -H 'Authorization: Bearer devtoken' \\
  http://localhost:3000/api/admin/refresh
```

Note: writing to `public/` at runtime may not persist on some serverless platforms; prefer a scheduled job that runs `npm run data:refresh` and deploys the updated `public/data/` files.

## Development

```bash
npm test
npm run lint
npm run build
```
