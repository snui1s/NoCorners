# Scope, dependencies and done

## Stay inside the request

The diff should contain what the user asked for and what that change needs, nothing else.

- Do not edit files the request does not reach. If a check fails on code you did not touch, say so and ask; do not fix it on the way. (In a real trial, three sessions asked to fix one file each edited two other files to get a failing full check to pass.) Where the NoCorners hooks are installed, the stop hook names such files and editing one asks the user.
- Do not reformat, rename or "tidy" code outside the lines you change. Whitespace churn hides the real change in review.
- If you notice a bug or a problem elsewhere, report it in one line at the end with the file and line. Fixing it is a separate request.
- If the change turns out to need more than the user asked for (a migration, a new endpoint, a shared helper), stop and say what and why before doing it.

## Dependencies

- Do not add a package when the standard library, the framework or a dependency already in the project does the job.
- When a new one is justified, say which, why, and what it costs (size, maintenance, licence), and wait for the user before installing.
- Add it with the project's own package manager and lockfile. Do not change unrelated version ranges or switch package managers.
- No second library for something the project already does one way (two HTTP clients, two date libraries, two form libraries).

## Architecture decisions

Write an ADR (`docs/adr/NNNN-short-title.md`, or wherever the project keeps them) before building when a decision is hard to reverse or affects several parts: a new service or datastore, a provider or vendor, the permission model, data retention, a framework or major library. Record the context, the options, the choice and its consequences. An accepted ADR is not edited; a new one supersedes it. Propose the ADR to the user; do not decide it alone.

## Done means

Work is finished only when all of these hold, with evidence from this session:

- The project's full check passes (lint, types, tests), run after the last edit.
- New behaviour has a test that failed before the change. A bug fix has a test that reproduces the bug.
- Nothing was suppressed, skipped or loosened to get there (see the main rules).
- For something new (a site, a page, a feature), the missing parts were listed, not only the present ones. Write down what a finished version of that kind of thing has, check each item exists, and say which do not. Checking only what you wrote cannot find what you left out.
- The final message lists the files changed and why, one line each, and anything left open: a check that could not pass, a question for the user, a problem noticed elsewhere.

If one of these cannot be met, say which and why. Do not call the work done.

## Report the checklists

Most skills end in a `## Checklist`, and so do the reference files that hold rules. Before you finish, go through the lists of the files that match the change, not all of them. Fix what fails. Then add one line to the final message, for all skills together:

`Checklists: backend layers, errors, testing. 18 pass, 1 fixed (no timeout on the vendor call), 3 not applicable. Not checked: access table (no database here).`

Look at the code or the screen before you count a line as a pass. Name every line you could not check. Do not print the lists. A change with no rule to check (a typo, a rename in one file) needs no line.

## Checklist

- [ ] The diff holds only what the request needs; other problems are reported, not fixed.
- [ ] No new package, or the user agreed to it first.
- [ ] A decision that is hard to reverse was proposed as an ADR.
- [ ] The full check passes, run after the last edit.
- [ ] New behaviour has a test that failed first.
- [ ] Nothing was suppressed, skipped or loosened.
- [ ] The missing parts of anything new were listed.
- [ ] The final message names each changed file with its reason, and what is left open.
- [ ] Nothing was committed, pushed or opened as a pull request without being asked.
