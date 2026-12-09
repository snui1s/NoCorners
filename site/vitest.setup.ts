import "@testing-library/jest-dom/vitest";

// jsdom has no matchMedia; default to a light system. Tests that care replace it.
Object.defineProperty(window, "matchMedia", {
  configurable: true,
  value: (query: string) => ({ matches: false, media: query }),
});
