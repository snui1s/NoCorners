import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { correctionProblems, looksLikeRepeatedCorrection, openCorrections, promptNotice, sessionNotice, unansweredRepeats } from "../assets/hooks/corrections-context.mjs";

const HEADER = "| Date | Correction | Seen | Mechanism | Where | Status |\n|---|---|---|---|---|---|\n";
const row = (date, text, status, seen = 1) => `| ${date} | ${text} | ${seen} | prose | - | ${status} |\n`;

function project(table) {
  const root = mkdtempSync(join(tmpdir(), "corrections-"));
  if (table !== undefined) {
    mkdirSync(join(root, "docs"), { recursive: true });
    writeFileSync(join(root, "docs/corrections.md"), `# Corrections log\n\n${HEADER}${table}\n## Still prose only\n\n- something\n`);
  }
  return root;
}

test("only_watch_and_open_rows_are_listed_newest_first_and_the_template_row_is_skipped", () => {
  const root = project(
    row("YYYY-MM-DD", "What went wrong, in one line", "enforced / open") +
      row("2026-11-01", "Raw SQL in a route", "enforced") +
      row("2026-11-02", "Named a hook useData", "watch") +
      row("2026-11-03", "Mocked our own module", "open", 2),
  );
  assert.deepEqual(openCorrections(root).map((c) => c.correction), ["Mocked our own module", "Named a hook useData"]);
});

test("the_session_notice_lists_open_corrections_and_caps_the_list", () => {
  let table = "";
  for (let day = 10; day < 25; day++) table += row(`2026-11-${day}`, `Mistake ${day}`, "watch");
  const message = sessionNotice(project(table));
  assert.match(message, /docs\/corrections\.md/);
  assert.match(message, /Mistake 24/);
  assert.doesNotMatch(message, /Mistake 10\b/);
  assert.match(message, /3 more/);
});

test("no_log_or_nothing_open_gives_no_session_notice", () => {
  assert.equal(sessionNotice(project()), "");
  assert.equal(sessionNotice(project(row("2026-11-01", "Raw SQL in a route", "enforced"))), "");
});

test("reproaches_about_a_repeated_mistake_are_recognised_in_english_and_thai", () => {
  for (const prompt of [
    "I told you not to use any here",
    "You did it again with the comments",
    "Why do you keep adding try/except?",
    "how many times do I have to say this",
    "stop doing that",
    "บอกแล้วว่าอย่าใช้ as any",
    "ทำอีกแล้วนะ",
    "กี่รอบแล้วเนี่ย",
    "เคยบอกไปแล้วเรื่องนี้",
  ]) {
    assert.ok(looksLikeRepeatedCorrection(prompt), prompt);
  }
});

test("ordinary_requests_that_say_again_are_not_treated_as_corrections", () => {
  for (const prompt of [
    "run the tests again",
    "รันอีกแล้วไม่ผ่าน ช่วยดูหน่อย",
    "try again with the new branch",
    "แก้อีกรอบหน่อย",
    "add the login page",
  ]) {
    assert.ok(!looksLikeRepeatedCorrection(prompt), prompt);
  }
});

test("the_prompt_notice_is_one_line_and_points_at_the_log", () => {
  const message = promptNotice(JSON.stringify({ prompt: "I told you to stop adding comments" }));
  assert.equal(message.split("\n").length, 1);
  assert.match(message, /docs\/corrections\.md/);
  assert.equal(promptNotice(JSON.stringify({ prompt: "run the tests again" })), "");
  assert.equal(promptNotice("not json"), "");
});

const full = (seen, mechanism, where, status) => `| 2026-12-01 | Raw SQL in a route | ${seen} | ${mechanism} | ${where} | ${status} |\n`;

test("a_correction_seen_twice_needs_a_check_or_a_recorded_decision", () => {
  const unanswered = (...cells) => unansweredRepeats(project(full(...cells))).length;
  assert.equal(unanswered(1, "none", "-", "watch"), 0);
  assert.equal(unanswered(2, "none", "-", "watch"), 1);
  assert.equal(unanswered(2, "prose", "no-shortcuts", "watch"), 1);
  assert.equal(unanswered(3, "none", "-", "open"), 1);
  assert.equal(unanswered(3, "prose", "", "open"), 1);
  assert.equal(unanswered(3, "prose", "no-shortcuts", "open"), 0);
  assert.equal(unanswered(3, "check", "ruff S608", "enforced"), 0);
});

const said = (prompt) => JSON.stringify({ session_id: "s", prompt });

test("a_repeated_correction_that_is_not_logged_is_asked_about_once", () => {
  const root = project("");
  promptNotice(said("I told you not to do that"), root);
  assert.match(correctionProblems(root, "s").join(), /has not changed since/);
  assert.deepEqual(correctionProblems(root, "s"), []);
});

test("nothing_is_asked_when_the_log_was_updated_or_the_prompt_was_ordinary", () => {
  const logged = project("");
  promptNotice(said("I told you not to do that"), logged);
  writeFileSync(join(logged, "docs/corrections.md"), `${HEADER}${full(1, "none", "-", "watch")}`);
  assert.deepEqual(correctionProblems(logged, "s"), []);

  const ordinary = project("");
  promptNotice(said("run the tests again"), ordinary);
  assert.deepEqual(correctionProblems(ordinary, "s"), []);
});

test("one_session_does_not_answer_for_another", () => {
  const root = project("");
  promptNotice(said("I told you not to do that"), root);
  assert.deepEqual(correctionProblems(root, "other"), []);
  assert.equal(correctionProblems(root, "s").length, 1);
});
