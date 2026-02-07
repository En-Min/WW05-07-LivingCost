import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PurchasingPowerCard } from "../PurchasingPowerCard";
import type { Dataset } from "@/lib/living-cost/schema";

const mockDataset: Dataset = {
  version: 1,
  generatedAt: "2024-01-01T00:00:00Z",
  locations: [
    { id: "us_palo_alto", label: "USA • Palo Alto", country: "US", currency: "USD" },
    { id: "us_portland", label: "USA • Portland", country: "US", currency: "USD" },
  ],
  items: [
    { id: "housing_rent", label: "Rent", aspect: "Housing", kind: "price", unit: "USD/month" },
  ],
  series: [
    {
      id: "s1",
      locationId: "us_palo_alto",
      itemId: "housing_rent",
      kind: "price",
      method: "observed",
      currency: "USD",
      unit: "USD/month",
      coverage: "city",
      sourceIds: ["zillow"],
      points: [
        { date: "2024-01", valueLocal: 3000, valueUSD: 3000, fxToUSD: 1 },
      ],
    },
    {
      id: "s2",
      locationId: "us_portland",
      itemId: "housing_rent",
      kind: "price",
      method: "observed",
      currency: "USD",
      unit: "USD/month",
      coverage: "city",
      sourceIds: ["zillow"],
      points: [
        { date: "2024-01", valueLocal: 1500, valueUSD: 1500, fxToUSD: 1 },
      ],
    },
  ],
  sources: [
    { id: "zillow", name: "Zillow", url: "https://zillow.com", accessedAt: "2024-01-01" },
  ],
};

describe("PurchasingPowerCard", () => {
  it("renders purchasing power header", () => {
    render(
      <PurchasingPowerCard
        dataset={mockDataset}
        selectedItemId="housing_rent"
        locationIds={["us_palo_alto", "us_portland"]}
      />
    );

    expect(screen.getByText("Purchasing Power")).toBeInTheDocument();
  });

  it("renders comparison card with content", () => {
    const { container } = render(
      <PurchasingPowerCard
        dataset={mockDataset}
        selectedItemId="housing_rent"
        locationIds={["us_palo_alto", "us_portland"]}
      />
    );

    expect(container.firstChild).not.toBeNull();
    expect(container.textContent).toContain("Portland");
    expect(container.textContent).toContain("Palo Alto");
  });

  it("returns null with fewer than 2 locations", () => {
    const { container } = render(
      <PurchasingPowerCard
        dataset={mockDataset}
        selectedItemId="housing_rent"
        locationIds={["us_palo_alto"]}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it("returns null with invalid item id", () => {
    const { container } = render(
      <PurchasingPowerCard
        dataset={mockDataset}
        selectedItemId="invalid_item"
        locationIds={["us_palo_alto", "us_portland"]}
      />
    );

    expect(container.firstChild).toBeNull();
  });
});
