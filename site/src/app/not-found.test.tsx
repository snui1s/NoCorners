import { render, screen } from "@testing-library/react";
import NotFound from "./not-found";

describe("NotFound", () => {
  it("says the page does not exist, in plain words", () => {
    render(<NotFound />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("That page does not exist.");
  });

  it("has one primary action that goes home", () => {
    const { container } = render(<NotFound />);
    const primary = container.querySelectorAll('[data-variant="primary"]');
    expect(primary).toHaveLength(1);
    expect(primary[0]).toHaveAttribute("href", "/");
  });

  it("points the header links at the home page, since this page has no sections", () => {
    render(<NotFound />);
    const nav = screen.getByRole("navigation", { name: "Page" });
    const hrefs = [...nav.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["/#how", "/#skills", "/#results", "/#install"]);
    expect(screen.getByRole("link", { name: "NoCorners" })).toHaveAttribute("href", "/#top");
  });

  it("gives every link a hover and focus change (rules 93, 95)", () => {
    const { container } = render(<NotFound />);
    const plain = [...container.querySelectorAll("a, button")]
      .filter((el) => !/(^|\s)hov:|focus-visible:/.test(el.className))
      .map((el) => el.textContent?.trim() || el.getAttribute("aria-label"));
    expect(plain).toEqual([]);
  });
});
