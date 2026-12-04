---
description: Turn a correction into a check or a design change, and log it in docs/corrections.md
---

I am correcting a mistake you made. Follow the no-shortcuts skill, section "When you are corrected", and its reference `corrections.md`:

1. Name the mistake in one line and fix the code if it is not fixed yet.
2. Look it up in `docs/corrections.md`. If it is listed, raise its Seen count; if not, add a row.
3. Propose the strongest mechanism that fits: design it out, then a check (lint rule, type setting, structure test, checker pattern), and prose in a skill only when a machine cannot check it. Say what it would reject, what it would still allow, and what it could wrongly flag.
4. Wait for my answer before adding a check or changing any guardrail file.
5. Once I agree: write the failing test first, watch it fail, add the check, run the full check, and update the row (mechanism, where, status).

Do not commit or push.

$ARGUMENTS
