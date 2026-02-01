import { describe, expect, test } from "vitest";

import { extractZillowCitySeries } from "./zillow";

describe("zillow", () => {
  test("extractZillowCitySeries extracts a city's monthly values as YYYY-MM", () => {
    const csv = [
      "RegionID,SizeRank,RegionName,RegionType,StateName,State,Metro,CountyName,2015-01-31,2015-02-28",
      "1,0,New York,city,NY,NY,Metro,County,2469.48,2483.95",
      "2,1,Palo Alto,city,CA,CA,Metro,County,100.0,101.0",
      "",
    ].join("\n");

    const points = extractZillowCitySeries({ csv, city: "Palo Alto", state: "CA" });
    expect(points).toEqual([
      { date: "2015-01", value: 100.0 },
      { date: "2015-02", value: 101.0 },
    ]);
  });
});
