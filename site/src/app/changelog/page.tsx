import type { Metadata } from "next";

import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ReleaseText } from "@/components/ReleaseText";
import { RELEASES } from "@/content/releases";

export const metadata: Metadata = {
  title: "Release notes",
  description: "What changed in each version of NoCorners, with the pull request behind each change.",
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// Written out the same way on the server and in the browser, whatever the visitor's locale.
function longDate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  const name = month === undefined ? undefined : MONTHS[month - 1];
  return name === undefined ? iso : `${day} ${name} ${year}`;
}

export default function Changelog() {
  return (
    <>
      <Header prefix="/" />
      <main id="main" className="mx-auto max-w-[880px] px-5 tablet:px-8">
        <section className="pb-10 pt-14 wide:pt-22">
          <p className="font-mono text-label uppercase tracking-[0.08em] text-code">Changelog</p>
          <h1 className="mt-4 font-display text-[clamp(2.6rem,7.5vw,5rem)] leading-[1.1] tracking-[-0.03em] wide:leading-[1.05]">
            Release notes
          </h1>
          <p className="mt-8 max-w-[34em] text-xl text-ink-2">
            What changed in each version, newest first. Each line links to the pull request that made the change.
          </p>
        </section>
        {RELEASES.map((release) => (
          <section
            key={release.version}
            aria-labelledby={`v${release.version}`}
            className="border-t border-rule pb-10 pt-10"
          >
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h2 id={`v${release.version}`} className="font-display text-[clamp(1.8rem,4.2vw,2.8rem)] leading-[1.15] tracking-[-0.02em]">
                {release.version}
              </h2>
              <time dateTime={release.date} className="font-mono text-label uppercase tracking-[0.08em] text-ink-2 tabular-nums">
                {longDate(release.date)}
              </time>
            </div>
            {release.summary !== "" && (
              <p className="mt-4 max-w-[40em] text-ink-2">
                <ReleaseText text={release.summary} />
              </p>
            )}
            {release.groups.map((group) => (
              <div key={group.title} className="mt-8">
                <h3 className="font-mono text-label uppercase tracking-[0.08em] text-code">{group.title}</h3>
                <ul className="mt-3 flex max-w-[40em] list-disc flex-col gap-3 pl-5 text-ink-2 marker:text-rule">
                  {group.items.map((item) => (
                    <li key={item}>
                      <ReleaseText text={item} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))}
        <Footer />
      </main>
    </>
  );
}
