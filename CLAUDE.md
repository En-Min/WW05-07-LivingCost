# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev           # Start dev server on localhost:3000
npm run build         # Production build
npm test              # Run all tests (vitest)
npm run test:watch    # Tests in watch mode
npm run lint          # ESLint
npm run data:refresh  # Fetch live data from APIs, write to public/data/v1.json
```

Run a single test file:
```bash
npx vitest run src/lib/living-cost/__tests__/math.test.ts
```

Use fixtures mode for faster data refresh during development:
```bash
LIVING_COST_MODE=fixtures npm run data:refresh
```

## Architecture

**Living Cost Explorer** is a Next.js app comparing living costs across cities (Palo Alto, New York, Portland, Amsterdam, Taipei, Tokyo) from Jan 2015 to present. It displays CPI indices and housing prices, normalized to USD using historical FX rates.

### Data Flow

```
External APIs (FRED, IMF, Zillow)
        ↓
scripts/data/buildDataset.ts    # Offline data pipeline
        ↓
data-cache/                     # Raw downloads (gitignored)
        ↓
public/data/v1.json             # Generated dataset (tracked in git)
        ↓
Client fetches JSON → Zod validation → React components
```

### Key Directories

- `src/app/` — Next.js App Router (layout, page, API routes)
- `src/components/` — React components (LivingCostExplorer is the main dashboard)
- `src/lib/living-cost/` — Core logic: Zod schemas, FX conversion, date utilities, math
- `scripts/data/` — Data pipeline: fetchers, parsers, dataset builder
- `public/data/` — Generated v1.json consumed by the frontend

### Data Model

Series are either `"price"` (with valueLocal/valueUSD/fxToUSD per point) or `"index"` (with index/yoyPct per point). Method indicates data quality: `observed` (market data), `official` (government indices), or `estimated` (derived).

Schema definitions live in `src/lib/living-cost/schema.ts`. Configuration (locations, items, data source URLs) is in `scripts/data/config.ts`.

### Adding New Data

1. Add location/item config to `scripts/data/config.ts`
2. Implement fetcher/parser in `scripts/data/`
3. Wire into `buildDataset.ts`
4. Run `npm run data:refresh` to regenerate

## Testing

Tests use **Vitest** with node environment. Path alias `@/` resolves to `./src/`.

```bash
npm test                        # Run all tests
npm run test:watch              # Watch mode
npx vitest run <path>           # Single file
npx vitest run --testNamePattern "token"  # Filter by test name
```

Test locations:
- `src/lib/living-cost/__tests__/` — Core logic tests (math, FX, schema validation)
- `scripts/data/*.test.ts` — Data pipeline tests (parsers, cache)
- `src/app/api/**/route.test.ts` — API endpoint tests

When adding API route tests, mock external dependencies like `buildDataset` and `fs/promises`.
