import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: "800",
  display: "swap",
  variable: "--font-bricolage",
});
const body = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
  variable: "--font-instrument",
});
const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-jetbrains",
});

export const metadata: Metadata = {
  title: "NoCorners: rules and checks that stop AI coding agents cutting corners",
  description:
    "Rules and automatic checks for AI coding agents working on Next.js and FastAPI projects. The only way past a failing check is to fix the real problem, so you do not have to watch the agent work.",
};

// The browser bar follows the system scheme (phones, rule 92). These are the page colours from
// globals.css; a metadata value cannot read a CSS variable.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1210" },
  ],
};

// Runs before first paint: the saved choice, else the system setting, so the page never flashes the
// wrong theme. Without it the page still follows the system through color-scheme.
const BOOT_THEME = `(function () {
  var theme = null;
  try {
    theme = localStorage.getItem("theme");
  } catch (e) {
    theme = null;
  }
  if (theme !== "light" && theme !== "dark") {
    theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.dataset.theme = theme;
})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${display.variable} ${body.variable} ${mono.variable} tablet:scroll-pt-14`}
    >
      <body>
        <Script id="boot-theme" strategy="beforeInteractive">
          {BOOT_THEME}
        </Script>
        <a
          href="#main"
          className="sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:left-3 focus-visible:top-3 focus-visible:z-10 focus-visible:rounded-control focus-visible:bg-paper focus-visible:px-4 focus-visible:py-3"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
