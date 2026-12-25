# When the user corrects you

A correction that is only remembered will be made again by the next session. Turn it into something that cannot be forgotten.

## When this applies

- The user corrects a mistake, or a reviewer comments on one. Log it the first time.
- The user corrects the same kind of mistake again, or says "I told you", "stop doing X", "บอกแล้ว". A hook may point this out.
- A reviewer repeats a comment from an earlier review.
- A check you wrote around a rule had to be fixed by a person.

## The first time

Fix the code. Then add a row to `docs/corrections.md` (template in `setup-guardrails/assets/docs/`): date, the correction in one line, Seen `1`, mechanism `none`, status `watch`. Each new session sees the `watch` and `open` rows, so the next one knows. If the mistake is cheap to make impossible now, go straight to the steps below.

## The second time, or when it is clearly worth a check

1. **Fix the code first**, then say in one line what the underlying cause was.
2. **Raise Seen** on the existing row instead of adding a new one.
3. **Pick the strongest mechanism that fits**, in this order:
   - **Design it out.** Change the API, type or structure so the mistake cannot be written (a typed wrapper instead of a string, one function that owns the rule).
   - **Add a check.** A lint rule or an extra ruff or Oxlint rule set, a mypy or tsconfig setting, a structure test, or a pattern in the suppression checker.
   - **Write it in a skill.** Only when a machine cannot check it.
4. **Write the failing test first** for a check: a case the check must reject and one it must allow. Run it, watch it fail, then add the check.
5. **Ask before adding it.** Say what you propose and why, in two lines, and wait. Adding or loosening checks changes what every later session is held to, so it is the user's call.
6. **Update the row**: mechanism, where it lives, and status `enforced` (or `open` if it stays prose).

The user can also start this at any time with `/nocorners:codify`.

Where the hooks are installed, the `Stop` hook reads the log: a row seen twice or more blocks once a turn until its status is `enforced`, or `open` with mechanism `prose` and the file that holds the rule. Choosing prose is the user's decision, so ask; never change the row only to get past the block.

## Rules for the new check

- It must not need an exemption on day one. Run it on the existing code; if it reports old violations, record a baseline (see `setup-guardrails`) instead of weakening the rule.
- Keep the message actionable: say what to do instead, not only what is wrong.
- Never satisfy a correction by lowering another check.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] The code was fixed first.
- [ ] The correction has a row in `docs/corrections.md`; a repeat raised Seen on the old row.
- [ ] A repeat came with a proposed check or design change, and the user was asked.
- [ ] A new check has a test that failed first, one case it rejects and one it allows.
- [ ] No other check was loosened.
