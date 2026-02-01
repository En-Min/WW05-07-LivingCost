import { describe, expect, test } from "vitest";

import { parseFredGraphCsv } from "../fred";
import { convertLocalToUsd, dailyToMonthlyAverage } from "../fx";

describe("fx", () => {
  test("dailyToMonthlyAverage aggregates daily FRED series into YYYY-MM monthly averages", () => {
    const csv = [
      "observation_date,DEXUSEU",
      "2015-01-01,1.0",
      "2015-01-02,1.2",
      "2015-02-01,2.0",
      "2015-02-02,",
      "2015-02-03,4.0",
      "",
    ].join("\n");

    const daily = parseFredGraphCsv(csv);
    const monthly = dailyToMonthlyAverage(daily);

    expect(monthly).toEqual([
      { date: "2015-01", value: 1.1 },
      { date: "2015-02", value: 3.0 },
    ]);
  });

  test("convertLocalToUsd supports USD-per-local and local-per-USD quotes", () => {
    expect(
      convertLocalToUsd({
        localAmount: 10,
        yearMonth: "2015-01",
        monthlyFx: [
          { date: "2015-01", value: 1.1 },
          { date: "2015-02", value: 1.2 },
        ],
        quote: "USD_PER_LOCAL",
      }),
    ).toBeCloseTo(11);

    expect(
      convertLocalToUsd({
        localAmount: 10000,
        yearMonth: "2015-01",
        monthlyFx: [{ date: "2015-01", value: 100 }],
        quote: "LOCAL_PER_USD",
      }),
    ).toBeCloseTo(100);
  });
});
