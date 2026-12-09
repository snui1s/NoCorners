import type { Metadata } from "next";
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
  title: "NoCorners: Claude Code skills and checks that block shortcuts",
  description:
    "Six skills and hooks for Claude Code on Next.js and FastAPI. A failing check can only be passed by fixing the code, so you do not have to watch Claude work.",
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
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>
        <Script id="boot-theme" strategy="beforeInteractive">
          {BOOT_THEME}
        </Script>
        {children}
      </body>
    </html>
  );
}
