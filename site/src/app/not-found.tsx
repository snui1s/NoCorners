import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { button } from "@/components/buttons";

export default function NotFound() {
  return (
    <>
      <Header prefix="/" />
      <main id="main" className="mx-auto max-w-[880px] px-5 tablet:px-8">
        <section className="pb-16 pt-14 wide:pt-22">
          <p className="font-mono text-label uppercase tracking-[0.08em] text-code">404</p>
          <h1 className="mt-4 max-w-[18ch] font-display text-[clamp(2.6rem,7.5vw,5rem)] leading-[1.1] tracking-[-0.03em] wide:leading-[1.05]">
            That page does not exist.
          </h1>
          <p className="mt-8 max-w-[34em] text-xl text-ink-2">
            The link may be old, or the address may have a typo. Everything on this site is on the home page.
          </p>
          <a href="/" data-variant="primary" className={`${button.base} ${button.primary} mt-8`}>
            Back to the home page
          </a>
        </section>
        <Footer />
      </main>
    </>
  );
}
