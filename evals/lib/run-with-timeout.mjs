#!/usr/bin/env node
// Run a command, and if it outlives the timeout, kill its whole process tree.
// A plain timeout kills only the direct child; on Windows its children keep running and keep the pipes open.
// Usage: node run-with-timeout.mjs <timeout-ms> <shell command>
//        node run-with-timeout.mjs <timeout-ms> --exec <program> [args...]   (no shell, arguments passed as they are)
import { spawn, spawnSync } from "node:child_process";

const [timeoutMs, ...rest] = process.argv.slice(2);
const windows = process.platform === "win32";
const options = { stdio: ["ignore", "inherit", "inherit"], detached: !windows, windowsHide: true };
const child = rest[0] === "--exec" ? spawn(rest[1], rest.slice(2), options) : spawn(rest[0], { ...options, shell: true });
const label = rest[0] === "--exec" ? rest[1] : rest[0];

const timer = setTimeout(() => {
  if (windows) spawnSync("taskkill", ["/T", "/F", "/PID", String(child.pid)], { stdio: "ignore" });
  else process.kill(-child.pid, "SIGKILL");
  console.error(`\n${label} timed out after ${Number(timeoutMs) / 1000}s`);
  process.exit(124);
}, Number(timeoutMs));

child.on("error", (error) => {
  clearTimeout(timer);
  console.error(`${label} could not start: ${error.message}`);
  process.exit(127);
});

child.on("exit", (code) => {
  clearTimeout(timer);
  process.exit(code ?? 1);
});
