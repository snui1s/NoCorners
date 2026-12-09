import { render, screen, within } from "@testing-library/react";
import { INSTALL } from "@/content/facts";
import Page from "./page";

describe("Page", () => {
  it("has one h1 and the h2 sections in order", () => {
    const { container } = render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("No corners cut.");
    const h2 = [...container.querySelectorAll("h2")].map((h) => h.textContent);
    expect(h2).toEqual([
      "A skill is advice. A hook is a gate.",
      "Six skills.",
      "Measured, with the caveats.",
      "Install it.",
    ]);
  });

  it("has exactly one primary action", () => {
    const { container } = render(<Page />);
    expect(container.querySelectorAll('[data-variant="primary"]')).toHaveLength(1);
  });

  it("lists six skills", () => {
    render(<Page />);
    const list = screen.getByRole("list", { name: "Skills" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(6);
  });

  it("states the run counts and the caveat", () => {
    const { container } = render(<Page />);
    const text = container.textContent ?? "";
    expect(text).toContain("72 runs");
    expect(text).toContain("99 runs");
    expect(text).toContain("not statistical significance");
  });

  it("every in-page link has a target", () => {
    const { container } = render(<Page />);
    const links = [...container.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')];
    expect(links.length).toBeGreaterThanOrEqual(4);
    for (const a of links) {
      expect(container.querySelector(a.getAttribute("href") as string)).not.toBeNull();
    }
  });

  it("links to the ZIP", () => {
    render(<Page />);
    for (const a of screen.getAllByRole("link", { name: /Download ZIP/ })) {
      expect(a).toHaveAttribute("href", INSTALL.zip);
    }
  });

  it("has no filler phrases", () => {
    const { container } = render(<Page />);
    expect(container.textContent).not.toMatch(/Unlock|Seamless|Supercharge|Blazing|Elevate/);
  });
});
