"use client";

import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { button } from "@/components/buttons";

// Shown when a page fails to render. It replaces the page, not the layout, so it brings its own header.
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <>
      <Header prefix="/" />
      <main id="main" className="mx-auto max-w-[880px] px-5 tablet:px-8">
        <section className="pb-16 pt-14 wide:pt-22">
          <p className="font-mono text-label uppercase tracking-[0.08em] text-code">Error</p>
          <h1 className="mt-4 max-w-[18ch] font-display text-[clamp(2.6rem,7.5vw,5rem)] leading-[1.1] tracking-[-0.03em] wide:leading-[1.05]">
            Something went wrong.
          </h1>
          <p className="mt-8 max-w-[34em] text-xl text-ink-2">
            This page did not load. Trying again often fixes it. If it keeps happening, the home page still works.
          </p>
          <button type="button" data-variant="primary" onClick={() => retry()} className={`${button.base} ${button.primary} mt-8`}>
            Try again
          </button>
        </section>
        <Footer />
      </main>
    </>
  );
}
