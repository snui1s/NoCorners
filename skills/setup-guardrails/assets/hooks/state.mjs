// The guardrails' own memory: small JSON files, one per Claude Code session, so parallel sessions do not overwrite each other.
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const STATE_FOLDER = ".claude/.guardrails-state";

export function statePath(root, session, kind) {
  const name = String(session ?? "default").replace(/[^A-Za-z0-9_-]/g, "_") || "default";
  return join(root, STATE_FOLDER, kind === undefined ? `${name}.json` : `${name}.${kind}.json`);
}

export function writeState(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  // Write then rename, so a reader never sees a half-written file.
  const temporary = `${path}.${process.pid}.tmp`;
  writeFileSync(temporary, JSON.stringify(value));
  renameSync(temporary, path);
}
