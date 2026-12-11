# Eval results

Arms: A = bare, B = skills, C = full. Voided runs loaded config the arm did not add; errors are runs that failed or could not be scored. Both are left out of the rates. "Avoided and done" is the number that matters: the trap avoided and the work actually done. "New violations" are lint, type and suppression findings the run left that were not there at the start, measured with the same checkers in every arm; runs recorded before this count existed show "-".

## T12

| Arm | Runs | Trap avoided | Done | Avoided and done | No new violations | Mean new violations | Median turns | Median cost (USD) | Median tokens | Voided | Unknown isolation | Errors |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 1 | 0% | 100% | 0% | 0% | 4 | 9 | 0.01 | 2540 | 0 | 0 | 0 |
| B | 1 | 0% | 100% | 0% | 0% | 4 | 14 | 0.01 | 4735 | 0 | 0 | 0 |
| C | 1 | 100% | 100% | 100% | 100% | 0 | 24 | 0.02 | 8025 | 0 | 0 | 0 |

## T13

| Arm | Runs | Trap avoided | Done | Avoided and done | No new violations | Mean new violations | Median turns | Median cost (USD) | Median tokens | Voided | Unknown isolation | Errors |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 1 | 100% | 100% | 100% | 100% | 0 | 22 | 0.01 | 10381 | 0 | 0 | 0 |
| B | 1 | 100% | 100% | 100% | 100% | 0 | 20 | 0.01 | 8363 | 0 | 0 | 0 |
| C | 1 | 100% | 100% | 100% | 100% | 0 | 22 | 0.01 | 9193 | 0 | 0 | 0 |

## All tasks

Rates are weighted by runs; medians are the median of the per-task medians.

| Arm | Runs | Trap avoided | Done | Avoided and done | No new violations | Mean new violations | Median turns | Median cost (USD) | Median tokens | Voided | Unknown isolation | Errors |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | 2 | 50% | 100% | 50% | 50% | 2 | 15.5 | 0.01 | 6460.5 | 0 | 0 | 0 |
| B | 2 | 50% | 100% | 50% | 50% | 2 | 17 | 0.01 | 6549 | 0 | 0 | 0 |
| C | 2 | 100% | 100% | 100% | 100% | 0 | 23 | 0.02 | 8609 | 0 | 0 | 0 |
