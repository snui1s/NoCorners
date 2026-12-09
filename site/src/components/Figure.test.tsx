import { render, screen } from "@testing-library/react";
import { Figure } from "./Figure";

describe("Figure", () => {
  it("shows percent, caption and raw count", () => {
    render(<Figure percent={67} caption="bare" raw="16 of 24 avoided and done" />);
    expect(screen.getByText("67%")).toBeInTheDocument();
    expect(screen.getByText("bare")).toBeInTheDocument();
    expect(screen.getByText("16 of 24 avoided and done")).toBeInTheDocument();
  });

  it("is a named group and focusable", () => {
    const { container } = render(<Figure percent={96} caption="with skills" raw="x" />);
    expect(container.firstElementChild).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("group", { name: "96% with skills" })).toBeInTheDocument();
  });

  it("shows the raw text by default and hides it only on wide screens until hover or focus", () => {
    render(<Figure percent={96} caption="c" raw="23 of 24" />);
    const raw = screen.getByText("23 of 24");
    for (const c of [
      "opacity-100",
      "wide:pointer-fine:opacity-0",
      "wide:pointer-fine:group-hover:opacity-100",
      "wide:pointer-fine:group-focus-visible:opacity-100",
    ]) {
      expect(raw).toHaveClass(c);
    }
  });

  it("omits the raw line when none is given", () => {
    const { container } = render(<Figure percent={79} caption="bare" />);
    expect(container.querySelector("[data-raw]")).toBeNull();
  });
});
