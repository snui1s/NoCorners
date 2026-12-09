import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-cls" });
  return { Bricolage_Grotesque: font, Instrument_Sans: font, JetBrains_Mono: font };
});

import RootLayout, { metadata } from "./layout";

describe("RootLayout", () => {
  it("sets lang=en and wraps children", () => {
    const html = renderToStaticMarkup(
      <RootLayout>
        <p>child</p>
      </RootLayout>,
    );
    expect(html).toContain('<html lang="en"');
    expect(html).toContain("<p>child</p>");
  });

  it("has the page title", () => {
    expect(metadata.title).toBe("NoCorners: rules and checks that stop AI coding agents cutting corners");
  });
});
