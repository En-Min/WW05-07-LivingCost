# Living Cost Explorer Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Ship a Next.js website that compares living costs across 6 locations from **Jan 2015 → latest** using **USD-by-default real prices** and **official indices/inflation**, with transparent labeling for observed vs estimated series, and a hybrid refresh workflow.

**Architecture:** A refresh script downloads official indices + FX + select observed datasets, builds a small versioned JSON dataset in `public/data/`, and the UI renders interactive charts/tables from that dataset. A protected admin endpoint can trigger a refresh for self-hosting, but the primary update path is a scheduled job (e.g. GitHub Actions) that commits refreshed JSON.

**Tech Stack:** Next.js (App Router) + TypeScript + Tailwind + Recharts, Node scripts via `tsx`, unit tests via `vitest`.

---

### Task 1: Add core data model + math utilities

**Files:**
- Create: `src/lib/living-cost/types.ts`
- Create: `src/lib/living-cost/date.ts`
- Create: `src/lib/living-cost/math.ts`
- Test: `src/lib/living-cost/__tests__/math.test.ts`

**Step 1: Write the failing test**
- Add tests for:
  - parsing/formatting `YYYY-MM`
  - `computeYoY()` for monthly index series (requires 12-month lookback)
  - `normalizeIndex()` base = `2015-01` → 100

Run: `npm test`
Expected: FAIL (module not found)

**Step 2: Implement minimal code**
- Implement pure functions in `src/lib/living-cost/*` to pass tests.

**Step 3: Re-run tests**
Run: `npm test`
Expected: PASS

---

### Task 2: Add FX ingestion (FRED) + monthly aggregation

**Files:**
- Create: `src/lib/living-cost/fred.ts`
- Create: `src/lib/living-cost/fx.ts`
- Test: `src/lib/living-cost/__tests__/fx.test.ts`

**Step 1: Write failing test**
- Use a tiny fixture CSV string for a daily FX series and assert:
  - monthly average is computed correctly
  - conversions handle “USD per EUR” vs “JPY per USD” style series

Run: `npm test`
Expected: FAIL

**Step 2: Implement minimal code**
- `parseFredCsv()` for `observation_date,value`
- `dailyToMonthlyAverage()`
- `convertToUsd(local, fxMeta, monthlyFx)`

**Step 3: Re-run tests**
Run: `npm test`
Expected: PASS

---

### Task 3: Add data refresh pipeline (official indices + Zillow housing + baselines)

**Files:**
- Create: `scripts/data/config.ts`
- Create: `scripts/data/cache.ts`
- Create: `scripts/data/zillow.ts`
- Create: `scripts/data/buildDataset.ts`
- Create: `scripts/data/refresh.ts`
- Create: `public/data/.gitkeep`
- Modify: `package.json`
- Test: `src/lib/living-cost/__tests__/buildDataset.test.ts`

**Step 1: Write failing test**
- Add a “fixtures mode” test that calls `buildDataset({fixtures:true})` and asserts:
  - 6 locations exist
  - CPI index series exist for US/NL/JP (monthly) and TW (yearly)
  - at least 1 observed series exists for US housing
  - output JSON passes schema validation

Run: `npm test`
Expected: FAIL

**Step 2: Implement minimal pipeline**
- Add `data:refresh` script that:
  - fetches FRED series for CPI (US/NL/JP) and FX (EUR, JPY, TWD)
  - fetches Zillow city home value series (ZHVI) + rent series (ZORI)
  - reads a small `baselines` object for non-US cities/items
  - writes `public/data/v1.json` + `public/data/sources.json`
- Add a caching layer under `data-cache/` for raw downloads.
- Add a fixtures mode that avoids network and uses embedded fixture CSV snippets.

**Step 3: Re-run tests**
Run: `npm test`
Expected: PASS

---

### Task 4: Build the UI (filters, chart, table, source transparency)

**Files:**
- Add: `src/components/LivingCostExplorer.tsx`
- Add: `src/components/SeriesChart.tsx`
- Add: `src/components/SeriesTable.tsx`
- Modify: `src/app/page.tsx`
- Modify: `src/app/globals.css` (only if needed)

**Step 1: Write minimal render test (optional)**
- If no UI test setup exists, skip and focus on unit-tested data logic.

**Step 2: Implement UI**
- Load `public/data/v1.json` on the client (or server) and render:
  - location multi-select
  - item selector (start with Housing + CPI)
  - currency toggle (USD/local)
  - toggles for Observed/Estimated/Index overlays
  - line chart and detail table with method/source labels

**Step 3: Manual verification**
Run: `npm run dev`
Expected: Explorer renders and controls update chart/table.

---

### Task 5: Add hybrid refresh endpoint (self-hosting)

**Files:**
- Add: `src/app/api/admin/refresh/route.ts`
- Modify: `README.md`

**Step 1: Implement protected POST endpoint**
- Require `Authorization: Bearer $ADMIN_REFRESH_TOKEN`
- Run `buildDataset()` and write files to `public/data/` (Node runtime only)

**Step 2: Manual verification**
Run: `ADMIN_REFRESH_TOKEN=devtoken npm run dev`
Expected: POST to `/api/admin/refresh` updates `public/data/v1.json`

---

### Task 6: Verification + cleanup

**Files:**
- Modify: `README.md`

**Steps**
- Run: `npm test`
- Run: `npm run lint`
- Run: `npm run build`
- Ensure repo has no large/unnecessary artifacts committed (no raw CSV caches).

