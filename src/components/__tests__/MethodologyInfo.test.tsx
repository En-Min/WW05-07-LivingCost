import { describe, it, expect } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { MethodologyInfo } from "../MethodologyInfo";

describe("MethodologyInfo", () => {
  it("renders without errors", () => {
    const { container } = render(<MethodologyInfo />);
    expect(container.firstChild).not.toBeNull();
  });

  it("contains About this data text", () => {
    const { container } = render(<MethodologyInfo />);
    expect(container.textContent).toContain("About this data");
  });

  it("toggles expanded state on button click", () => {
    const { container } = render(<MethodologyInfo />);
    const button = container.querySelector("button");
    expect(button).not.toBeNull();

    expect(button!.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(button!);
    expect(button!.getAttribute("aria-expanded")).toBe("true");
  });
});
