import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { DatePicker } from "../DatePicker";

describe("DatePicker", () => {
  const mockDates = ["2015-01", "2015-02", "2016-01"];

  it("renders with label", () => {
    const { container } = render(
      <DatePicker
        label="Base Date"
        value="2015-01"
        onChange={() => {}}
        availableDates={mockDates}
      />
    );
    expect(container.textContent).toContain("Base Date");
  });

  it("renders a select element", () => {
    const { container } = render(
      <DatePicker
        label="Test Date"
        value="2015-01"
        onChange={() => {}}
        availableDates={mockDates}
      />
    );
    expect(container.querySelector("select")).not.toBeNull();
  });

  it("calls onChange when selection changes", () => {
    const handleChange = vi.fn();
    const { container } = render(
      <DatePicker
        label="Test Date"
        value="2015-01"
        onChange={handleChange}
        availableDates={mockDates}
      />
    );

    const select = container.querySelector("select")!;
    fireEvent.change(select, { target: { value: "2016-01" } });
    expect(handleChange).toHaveBeenCalledWith("2016-01");
  });

  it("shows empty state when no dates available", () => {
    const { container } = render(
      <DatePicker
        label="Test Date"
        value=""
        onChange={() => {}}
        availableDates={[]}
      />
    );
    expect(container.textContent).toContain("No dates available");
  });
});
