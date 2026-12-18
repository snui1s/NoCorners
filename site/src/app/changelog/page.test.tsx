import { render, screen, within } from "@testing-library/react";
import { RELEASES } from "@/content/releases";
import Changelog, { metadata } from "./page";

describe("Changelog", () => {
  it("has one h1 and a heading per release, newest first", () => {
    render(<Changelog />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Release notes");
    const versions = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(versions).toEqual(RELEASES.map((r) => r.version));
  });

  it("gives each release its date as a machine-readable time", () => {
    const { container } = render(<Changelog />);
    expect([...container.querySelectorAll("time")].map((t) => t.getAttribute("datetime"))).toEqual(RELEASES.map((r) => r.date));
  });

  it("shows code as code and links each pull request number to GitHub", () => {
    render(<Changelog />);
    const newest = screen.getByRole("region", { name: RELEASES[0]?.version });
    const items = RELEASES[0]?.groups.flatMap((group) => group.items) ?? [];
    const code = /`([^`]+)`/.exec(items.join("\n"))?.[1];
    const pull = /\(#(\d+)/.exec(items.join("\n"))?.[1];
    expect(code).toBeDefined();
    expect(pull).toBeDefined();
    expect(within(newest).getAllByText(code ?? "")[0]?.tagName).toBe("CODE");
    const links = within(newest).getAllByRole("link", { name: `#${pull}` });
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(link).toHaveAttribute("href", `https://github.com/snui1s/NoCorners/pull/${pull}`);
  });

  it("points the header links at the home page, since this page has no sections", () => {
    render(<Changelog />);
    const nav = screen.getByRole("navigation", { name: "Page" });
    expect([...nav.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual(["/#how", "/#skills", "/#results", "/#install"]);
  });

  it("gives every link a hover and focus change (rules 93, 95)", () => {
    const { container } = render(<Changelog />);
    const plain = [...container.querySelectorAll("a, button")]
      .filter((el) => !/(^|\s)hov:|focus-visible:/.test(el.className))
      .map((el) => el.textContent?.trim() || el.getAttribute("aria-label"));
    expect(plain).toEqual([]);
  });

  it("has its own title and description", () => {
    expect(metadata.title).toBe("Release notes");
    expect(String(metadata.description)).toMatch(/changed in each version/);
  });
});
