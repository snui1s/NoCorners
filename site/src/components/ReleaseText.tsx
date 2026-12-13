import type { ReactNode } from "react";

import { INSTALL } from "@/content/facts";

const link =
  "underline underline-offset-4 transition-colors duration-(--motion-ui) ease-out hov:text-brand";

// Pull request numbers such as #28 become links; the rest stays text.
function pullRequests(text: string, key: string): ReactNode[] {
  return text.split(/(#\d+)/).map((part, i) =>
    /^#\d+$/.test(part) ? (
      <a key={`${key}-${i}`} href={`${INSTALL.repo}/pull/${part.slice(1)}`} className={link}>
        {part}
      </a>
    ) : (
      part
    ),
  );
}

function code(text: string, key: string): ReactNode[] {
  return text.split(/(`[^`]+`)/).flatMap((part, i) =>
    part.startsWith("`") && part.endsWith("`") ? (
      <code key={`${key}-${i}`} className="font-mono text-[0.9em] text-code">
        {part.slice(1, -1)}
      </code>
    ) : (
      pullRequests(part, `${key}-${i}`)
    ),
  );
}

type Props = { text: string };

/** One line of CHANGELOG.md: its **bold** lead, `code` and pull request numbers. */
export function ReleaseText({ text }: Props) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/).flatMap((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i} className="font-semibold text-ink">
            {code(part.slice(2, -2), `b${i}`)}
          </strong>
        ) : (
          code(part, `t${i}`)
        ),
      )}
    </>
  );
}
