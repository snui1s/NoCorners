import type { Metadata } from "next";
import { Bricolage_Grotesque, JetBrains_Mono, Newsreader } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: "800",
  display: "swap",
  variable: "--font-bricolage",
});
const body = Newsreader({
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
  variable: "--font-newsreader",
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
    "Six skills and hooks for Next.js and FastAPI. A suppression with no rule code, or a bare noqa, fails the check, and Claude fixes the code.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
