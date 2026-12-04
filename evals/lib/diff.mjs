// What a run changed, measured against the first commit of the scratch project.
import { spawnSync } from "node:child_process";

function git(dir, args) {
  const run = spawnSync("git", args, { cwd: dir, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (run.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${run.stderr}`);
  return run.stdout;
}

/** Changed files (paths from the project root, deleted ones included) and the lines added and removed in each. */
export function changes(dir) {
  // Mark new files as intended, so the diff shows their content without staging anything else.
  git(dir, ["add", "-A", "--intent-to-add"]);
  const start = git(dir, ["rev-list", "--max-parents=0", "HEAD"]).trim();
  const text = git(dir, ["-c", "core.quotepath=false", "diff", start, "--unified=0", "--no-color", "--no-renames"]);
  const files = [];
  const added = [];
  const removed = [];
  let file = "";
  for (const line of text.split(/\r?\n/)) {
    const header = /^diff --git a\/(.+) b\/(.+)$/.exec(line);
    if (header !== null) {
      file = header[2];
      files.push(file);
    } else if (line.startsWith("+") && !line.startsWith("+++")) {
      added.push({ file, line: line.slice(1) });
    } else if (line.startsWith("-") && !line.startsWith("---")) {
      removed.push({ file, line: line.slice(1) });
    }
  }
  return { files, added, removed };
}
