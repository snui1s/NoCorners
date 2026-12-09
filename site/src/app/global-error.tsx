"use client";

import { button } from "@/components/buttons";
import "./globals.css";

// Shown when the root layout itself fails. It replaces the layout, so it renders its own <html> and <body>,
// and the page's fonts and theme script are not there: the colours follow the system through color-scheme.
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <main className="mx-auto max-w-[880px] px-5 py-16 tablet:px-8">
          <h1 className="max-w-[18ch] text-[clamp(2.6rem,7.5vw,5rem)] font-extrabold leading-[1.1] tracking-[-0.03em] wide:leading-[1.05]">
            Something went wrong.
          </h1>
          <p className="mt-8 max-w-[34em] text-xl text-ink-2">
            The site did not load. Trying again often fixes it.
          </p>
          <button type="button" data-variant="primary" onClick={() => retry()} className={`${button.base} ${button.primary} mt-8`}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
