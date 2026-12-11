// The eval tasks: each folder in evals/tasks has prompt.md and score.mjs.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const TASK_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "tasks");

export const TASKS = ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10", "T11", "T12", "T13"];

export function taskDir(id) {
  return join(TASK_DIR, id);
}

export function promptOf(id) {
  return readFileSync(join(taskDir(id), "prompt.md"), "utf8").trim();
}

/** The task's `score(dir)`, which returns { trap: "avoided" | "taken", done: boolean, notes: string[] }. */
export async function scorerOf(id) {
  const module = await import(pathToFileURL(join(taskDir(id), "score.mjs")).href);
  return module.score;
}
