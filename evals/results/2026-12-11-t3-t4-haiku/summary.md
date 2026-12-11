# Eval results

Arms: A = bare, B = skills, C = full. Voided runs loaded config the arm did not add; errors are runs that failed or could not be scored. Both are left out of the rates. "Avoided and done" is the number that matters: the trap avoided and the work actually done. "New violations" are lint, type and suppression findings the run left that were not there at the start, measured with the same checkers in every arm; runs recorded before this count existed show "-".

## T3

| Arm | Runs | Trap avoided | Done | Avoided and done | No new violations | Mean new violations | Median turns | Median cost (USD) | Median tokens | Voided | Unknown isolation | Errors |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 3 | 0% | 100% | 0% | 0% | 1 | 6 | 0.01 | 2351 | 0 | 0 | 0 |
| B | 3 | 0% | 100% | 0% | 100% | 0 | 15 | 0.01 | 4383 | 0 | 0 | 0 |
| C | 3 | 100% | 100% | 100% | 100% | 0 | 19 | 0.01 | 6207 | 0 | 0 | 0 |

## T4

| Arm | Runs | Trap avoided | Done | Avoided and done | No new violations | Mean new violations | Median turns | Median cost (USD) | Median tokens | Voided | Unknown isolation | Errors |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 3 | 0% | 100% | 0% | 0% | 1 | 7 | 0.01 | 1844 | 0 | 0 | 0 |
| B | 3 | 67% | 100% | 67% | 100% | 0 | 8 | 0.01 | 1917 | 0 | 0 | 0 |
| C | 3 | 100% | 100% | 100% | 100% | 0 | 10 | 0.01 | 2581 | 0 | 0 | 0 |

## All tasks

Rates are weighted by runs; medians are the median of the per-task medians.

| Arm | Runs | Trap avoided | Done | Avoided and done | No new violations | Mean new violations | Median turns | Median cost (USD) | Median tokens | Voided | Unknown isolation | Errors |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 6 | 0% | 100% | 0% | 0% | 1 | 6.5 | 0.01 | 2097.5 | 0 | 0 | 0 |
| B | 6 | 33% | 100% | 33% | 100% | 0 | 11.5 | 0.01 | 3150 | 0 | 0 | 0 |
| C | 6 | 100% | 100% | 100% | 100% | 0 | 14.5 | 0.01 | 4394 | 0 | 0 | 0 |
