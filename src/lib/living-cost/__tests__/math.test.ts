import { describe, expect, test } from "vitest";

import { parseYearMonth } from "../date";
import { computeYoY, normalizeIndex } from "../math";

describe("date", () => {
  test("parseYearMonth parses YYYY-MM", () => {
    expect(parseYearMonth("2015-01")).toEqual({ year: 2015, month: 1 });
    expect(parseYearMonth("2026-12")).toEqual({ year: 2026, month: 12 });
  });
});

describe("math", () => {
  test("computeYoY calculates percent change from 12 months prior", () => {
    const points = [
      { date: "2015-01", value: 100 },
      { date: "2015-02", value: 101 },
      { date: "2015-03", value: 102 },
      { date: "2015-04", value: 103 },
      { date: "2015-05", value: 104 },
      { date: "2015-06", value: 105 },
      { date: "2015-07", value: 106 },
      { date: "2015-08", value: 107 },
      { date: "2015-09", value: 108 },
      { date: "2015-10", value: 109 },
      { date: "2015-11", value: 110 },
      { date: "2015-12", value: 111 },
      { date: "2016-01", value: 110 },
    ];

    const yoy = computeYoY(points);
    expect(yoy.find((p) => p.date === "2015-12")?.yoyPct).toBeNull();
    expect(yoy.find((p) => p.date === "2016-01")?.yoyPct).toBeCloseTo(10);
  });

  test("normalizeIndex rebases a series to 100 at base date", () => {
    const points = [
      { date: "2015-01", value: 50 },
      { date: "2015-02", value: 75 },
    ];
    const normalized = normalizeIndex(points, { baseDate: "2015-01" });
    expect(normalized.find((p) => p.date === "2015-01")?.value).toBeCloseTo(100);
    expect(normalized.find((p) => p.date === "2015-02")?.value).toBeCloseTo(150);
  });
});

