# Known debt

These files still break rules that the checks enforce for new code. Do not copy their patterns into new code, and do not use them as examples. The count may only go down: fixing a file lowers it, and a new violation fails the check. Generated from `.claude/guardrails-baseline.json`.

| File | Checker | Rule | Violations |
|---|---|---|---|
| skills/setup-guardrails/assets/anti-slop/shared/lexical-type-parameters.ts | ts-suppressions | `as unknown as T` is not allowed; decode | 1 |
| skills/setup-guardrails/assets/anti-slop/shared/type-alias-resolution.ts | ts-suppressions | `as unknown as T` is not allowed; decode | 1 |
