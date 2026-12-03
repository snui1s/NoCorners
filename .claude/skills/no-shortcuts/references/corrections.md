# When the user corrects you

A correction that is only remembered will be made again by the next session. Turn it into something that cannot be forgotten.

## When this applies

- The user corrects the same kind of mistake a second time, or says "again", "I told you", "stop doing X".
- A reviewer repeats a comment from an earlier review.
- A check you wrote around a rule had to be fixed by a person.

## What to do

1. **Fix the code first**, then say in one line what the underlying cause was.
2. **Pick the strongest mechanism that fits**, in this order:
   - **Design it out.** Change the API, type or structure so the mistake cannot be written (a typed wrapper instead of a string, one function that owns the rule).
   - **Add a check.** A lint rule or an extra ruff or Oxlint rule set, a mypy or tsconfig setting, a structure test, or a pattern in the suppression checker.
   - **Write it in a skill.** Only when a machine cannot check it.
3. **Write the failing test first** for a check: a case the check must reject and one it must allow. Run it, watch it fail, then add the check.
4. **Ask before adding it.** Say what you propose and why, in two lines, and wait. Adding or loosening checks changes what every later session is held to, so it is the user's call.
5. **Record it** in `docs/corrections.md` (template in `setup-guardrails/assets/docs/`): date, the correction, the mechanism, where it lives, and whether it is enforced or still open.

## Rules for the new check

- It must not need an exemption on day one. Run it on the existing code; if it reports old violations, record a baseline (see `setup-guardrails`) instead of weakening the rule.
- Keep the message actionable: say what to do instead, not only what is wrong.
- Never satisfy a correction by lowering another check.
