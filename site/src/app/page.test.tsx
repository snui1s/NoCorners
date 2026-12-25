import { render, screen, within } from "@testing-library/react";
import { INSTALL } from "@/content/facts";
import Page from "./page";

describe("Page", () => {
  it("has one h1 and the h2 sections in order", () => {
    const { container } = render(<Page />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Your AI agent must fix the problem, not hide it.");
    const h2 = [...container.querySelectorAll("h2")].map((h) => h.textContent);
    expect(h2).toEqual([
      "Advice gets skipped. A gate does not.",
      "Nine skills.",
      "Does it work? Here are the numbers.",
      "Install it.",
    ]);
  });

  it("has exactly one primary action", () => {
    const { container } = render(<Page />);
    expect(container.querySelectorAll('[data-variant="primary"]')).toHaveLength(1);
  });

  it("lists nine skills", () => {
    render(<Page />);
    const list = screen.getByRole("list", { name: "Skills" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(9);
  });

  it("states the run counts and the caveat", () => {
    const { container } = render(<Page />);
    const text = container.textContent ?? "";
    expect(text).toContain("72 runs");
    expect(text).toContain("117 runs");
    expect(text).toContain("a hint, not proof");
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

  it("links each skill to its folder in the repository", () => {
    render(<Page />);
    const list = screen.getByRole("list", { name: "Skills" });
    for (const a of within(list).getAllByRole("link")) {
      expect(a.getAttribute("href")).toMatch(/^https:\/\/github\.com\/snui1s\/NoCorners\/tree\/main\/skills\/[a-z-]+$/);
    }
    expect(within(list).getAllByRole("link")).toHaveLength(9);
  });

  it("offers the install, setup and new-project commands, each copy button named for its command", () => {
    render(<Page />);
    const names = screen.getAllByRole("button", { name: /^Copy / }).map((b) => b.getAttribute("aria-label"));
    expect(names).toEqual([
      "Copy /plugin marketplace add snui1s/NoCorners",
      "Copy /plugin install nocorners@nocorners",
      "Copy /nocorners:setup",
      "Copy /nocorners:new nextjs fastapi",
      "Copy npx skills add snui1s/NoCorners",
    ]);
  });

  it("says the new-project command is for an empty folder", () => {
    const { container } = render(<Page />);
    expect(container.textContent).toContain("In an empty folder, this makes one");
  });

  it("links to the release notes from the footer", () => {
    render(<Page />);
    expect(screen.getByRole("link", { name: "Release notes" })).toHaveAttribute("href", "/changelog");
  });

  it("says that the rules alone do not block, and when other agents are checked", () => {
    const { container } = render(<Page />);
    expect(container.textContent).toContain("On their own they are advice");
    expect(container.textContent).toContain("before each commit instead of after each edit");
  });
});

