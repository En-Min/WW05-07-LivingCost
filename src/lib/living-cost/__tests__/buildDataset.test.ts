import { describe, expect, test } from "vitest";

import { DatasetSchema } from "../schema";

describe("buildDataset", () => {
  test("fixtures mode builds a valid dataset with expected locations and series", async () => {
    const { buildDataset } = await import("../../../../scripts/data/buildDataset");
    const dataset = await buildDataset({ mode: "fixtures" });

    const parsed = DatasetSchema.safeParse(dataset);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.locations).toHaveLength(6);

    const ids = new Set(parsed.data.locations.map((l) => l.id));
    expect(ids).toEqual(
      new Set([
        "us_palo_alto",
        "us_new_york",
        "us_portland",
        "nl_amsterdam",
        "tw_taipei",
        "jp_tokyo",
      ]),
    );

    const hasUsCpi = parsed.data.series.some(
      (s) => s.kind === "index" && s.itemId === "cpi_all" && s.locationId === "us_palo_alto",
    );
    expect(hasUsCpi).toBe(true);

    const hasObservedHomeValue = parsed.data.series.some(
      (s) => s.kind === "price" && s.itemId === "housing_buy" && s.method === "observed",
    );
    expect(hasObservedHomeValue).toBe(true);
  });
});

