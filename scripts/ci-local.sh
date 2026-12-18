#!/usr/bin/env bash
# Runs the steps of .github/workflows/test.yml on this machine, in the same order, so a change can be checked without waiting for
# GitHub. The workflow stays: it still runs on every pull request, on Ubuntu and Windows. This covers only the OS you run it on.
# Usage: bash scripts/ci-local.sh [--fresh]
#   --fresh  also reinstall the website's packages from its lockfile (npm ci), as CI does. Without it, installed packages are used.
set -u
cd "$(dirname "$0")/.."

# Keep this in step with the version in .github/workflows/test.yml.
OXLINT_VERSION="1.95.0"
TOOLCHAIN="${NOCORNERS_CI_CACHE:-$HOME/.cache/nocorners-ci}/oxlint-toolchain-$OXLINT_VERSION"

failed=()
step() {
  local name="$1"
  shift
  printf '\n== %s\n' "$name"
  if "$@"; then
    printf '   ok: %s\n' "$name"
  else
    printf '   FAILED: %s\n' "$name"
    failed+=("$name")
  fi
}

install_site() {
  if [ "${1:-}" = "--fresh" ] || [ ! -d site/node_modules ]; then
    (cd site && npm ci --no-audit --no-fund)
  else
    echo "using the website's installed packages (pass --fresh to reinstall them)"
  fi
}

install_oxlint() {
  if [ ! -d "$TOOLCHAIN/node_modules/oxlint" ]; then
    mkdir -p "$TOOLCHAIN" &&
      (cd "$TOOLCHAIN" && npm init -y >/dev/null && npm install --no-audit --no-fund "oxlint@$OXLINT_VERSION" "@oxlint/plugins@$OXLINT_VERSION")
  fi
}

oxlint_dir() { (cd "$TOOLCHAIN" && (pwd -W 2>/dev/null || pwd)); }

pytest_run() {
  local files=(skills/setup-guardrails/assets/python/test_check_suppressions.py skills/setup-guardrails/assets/python/test_structure_template.py)
  if python -c "import pytest" 2>/dev/null; then
    python -m pytest -q "${files[@]}"
  else
    uv run --no-project --with pytest python -m pytest -q "${files[@]}"
  fi
}

step "Validate the skills" node scripts/validate-skills.mjs
step "Install the website's packages" install_site "${1:-}"
step "Guardrails on this repository" node skills/setup-guardrails/assets/hooks/run-checks.mjs --full
step "Install the Oxlint toolchain" install_oxlint
OXLINT_DIR="$(oxlint_dir)"
export OXLINT_DIR
step "Node tests" node --test scripts/*.test.mjs skills/setup-guardrails/scripts/*.test.mjs
step "Eval suite tests (no Claude calls)" bash -c 'PYTHON=python node evals/setup.mjs && node --test evals/*.test.mjs'
step "Python tests" pytest_run

printf '\n'
if [ "${#failed[@]}" -eq 0 ]; then
  echo "ALL STEPS PASSED on this machine ($(uname -s)). GitHub also runs Ubuntu and Windows."
else
  echo "FAILED: ${#failed[@]} step(s):"
  printf '  - %s\n' "${failed[@]}"
  exit 1
fi
