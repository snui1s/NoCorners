# Contributing to NoCorners

NoCorners gets better every time someone catches Claude cutting a corner and turns it into a rule. You do not need to know the whole repository to help: one real mistake, written up well, is a useful contribution.

## Ways to help

| You have | Do this |
|---|---|
| A transcript where Claude took a shortcut the skills did not stop | Open a **Rule proposal** issue with the snippet |
| A lint rule or check that fired on good code | Open a **False positive** issue with the smallest code that triggers it |
| Ran NoCorners on a real project | Share what loaded, what was caught and what slipped through (see [Help wanted](#help-wanted)) |
| Time to code | Pick an issue labelled `good first issue` or `help wanted`, or an item below |

## Help wanted

These are open, and each is a good first pull request.

- **Run the eval pilot.** [evals/README.md](evals/README.md) runs thirteen trap tasks with and without NoCorners. Share your `summary.md` and the Claude Code version and model you used. A new trap task, from a shortcut you have seen, is welcome too.
- **Prove what is still unproven.** The `PreToolUse` permission prompt, installing through `/plugin install`, and a control run without the skills have never been tried in a real session. Run one, and add the result to [docs/superpowers/trials](docs/superpowers/trials/).
- **Close a known limit.** The README section "Rules not enforced by tools" lists the gaps in rules that exist, such as the colour rule missing a colour inside a longer `style` value. Each one is a small, test-first change.
- **Turn a prose rule into a check.** Any rule in a `SKILL.md` that a machine could check belongs in a tool. Propose how.
- **Real-project examples.** References that show code from a real project teach better than invented code. Bring a short, anonymised example.

## How a rule gets in

Every rule answers three questions. A proposal that answers them is easy to accept.

1. **What mistake does it stop?** Show code Claude actually wrote, not a hypothetical.
2. **Can a machine check it?** If yes, it goes into a tool (a lint rule, a structure test, a checker pattern) with tests. A skill only holds what a machine cannot check. See the order of preference in [corrections.md](skills/no-shortcuts/references/corrections.md).
3. **What does it cost?** False positives, slower checks, rules that clash with an existing one. Say which existing rule it touches.

A rule that is a taste preference with no mistake behind it will usually be declined.

## Writing skills

Skills are read by Claude, so they follow a few hard limits. `node scripts/validate-skills.mjs` checks the first three.

- `SKILL.md` has `name` and `description` frontmatter; `description` is at most 1024 characters and names the tasks that should load the skill.
- `SKILL.md` is at most 120 lines. It routes to `references/`; details live there.
- Every relative link resolves.
- Write in plain English: short sentences, active voice, one term per thing. Say what to do, then why, in one line.
- A new reference file is linked from its `SKILL.md`, with a line saying when to open it.
- Update the README when you add, remove or change a rule. It lists every rule so users can see what they install.

## Writing checks

- **Test first.** Add a failing test that shows the mistake, then make it pass. Add a test that shows good code still passes.
- **Lint rules** (`skills/setup-guardrails/assets/oxlint-react`, `assets/anti-slop`) are tested against the real `oxlint`. Set up the toolchain once:

  ```
  mkdir ../oxlint-toolchain && cd ../oxlint-toolchain
  npm init -y
  npm install oxlint@1.95.0 @oxlint/plugins@1.95.0
  ```

  Then set `OXLINT_DIR` to that folder's absolute path before running the tests.
- **Python checks** are clean under `ruff` and `mypy --strict`, like the code they guard.
- **Hooks** never block on old code: new checks go through the baseline (`baseline.mjs`), so only new violations fail.
- A check never adds a way to switch itself off in the code it checks.

## Before you open a pull request

Run what the CI runs, on Linux or Windows:

```
node skills/setup-guardrails/assets/hooks/run-checks.mjs --full
node --test scripts/*.test.mjs skills/setup-guardrails/scripts/*.test.mjs
python -m pytest -q skills/setup-guardrails/assets/python/test_check_suppressions.py skills/setup-guardrails/assets/python/test_structure_template.py
node evals/setup.mjs
node --test evals/*.test.mjs
```

`bash scripts/ci-local.sh` runs all of the above in the CI's order on your machine (it covers your operating system only; the CI also runs Linux and Windows).

On GitHub the tests run on a pull request only when a maintainer adds the `ci` label, and again when it is merged into `main`. To run them again on the same pull request, remove the label and add it back.

Keep one change per pull request, and fill in the template. NoCorners holds itself to its own rules: no suppressions, no excuse comments, no unrelated edits.

The repository runs its own guardrails. `.claude/settings.json` points the hooks at `skills/setup-guardrails/assets/hooks/`, so a session here uses the hooks as they are in your branch. `.claude/guardrails.json` holds the full check (the first command above): skill validation and both suppression checkers, against the baseline in `.claude/guardrails-baseline.json`. The tests are left out of the Stop hook because the rule tests need the Oxlint toolchain; run them yourself. When you correct Claude here, log it in [docs/corrections.md](docs/corrections.md).

## License

By contributing you agree that your work is released under the [MIT License](LICENSE).
