import assert from "node:assert/strict";
import { test } from "node:test";

import { findViolations } from "../assets/typescript/check-suppressions.mjs";

const count = (source) => findViolations(source).length;

test("flags_ts_ignore_and_ts_nocheck", () => {
  assert.equal(count("// @ts-ignore\nconst a: number = 's';\n"), 1);
  assert.equal(count("// @ts-nocheck\n"), 1);
});

test("flags_ts_expect_error_without_description", () => {
  assert.equal(count("// @ts-expect-error\nfoo();\n"), 1);
});

test("accepts_ts_expect_error_with_description", () => {
  assert.equal(count("// @ts-expect-error -- vendor type is wrong until v3\nfoo();\n"), 0);
});

test("flags_disable_without_rule_name", () => {
  assert.equal(count("// oxlint-disable-next-line\nfoo();\n"), 1);
  assert.equal(count("/* eslint-disable */\n"), 1);
});

test("flags_disable_with_rule_but_no_reason", () => {
  assert.equal(count("// oxlint-disable-next-line anti-slop/no-runtime-typeof\nfoo();\n"), 1);
});

test("accepts_disable_with_rule_and_reason", () => {
  assert.equal(count("// oxlint-disable-next-line anti-slop/no-runtime-typeof -- parses the untyped webhook body\nfoo();\n"), 0);
});

test("flags_as_any_and_angle_bracket_any", () => {
  assert.equal(count("const x = data as any;\n"), 1);
  assert.equal(count("const y = <any>data;\n"), 1);
});

test("flags_as_unknown_as", () => {
  assert.equal(count("const z = data as unknown as Doc;\n"), 1);
});

test("does_not_flag_the_words_inside_strings", () => {
  assert.equal(count('const m = "write // @ts-ignore here";\n'), 0);
  assert.equal(count("const n = `x as any y`;\n"), 0);
});

test("reports_line_numbers", () => {
  assert.deepEqual(findViolations("a();\nb as any;\n").map((v) => v.line), [2]);
});

test("flags_blanket_disable_that_only_has_a_reason", () => {
  assert.equal(count("// eslint-disable-next-line -- reason\nfoo();\n"), 1);
  assert.equal(count("/* eslint-disable -- reason */\n"), 1);
});

test("flags_decorative_separator_comments", () => {
  assert.equal(count("// ===== Auth =====\nfoo();\n"), 1);
  assert.equal(count("/* ---------- */\n"), 1);
});

test("flags_step_narration_and_end_marker_and_emoji_comments", () => {
  assert.equal(count("// Step 1: validate\n"), 1);
  assert.equal(count("}  // end if\n"), 1);
  assert.equal(count("// \u2705 validation\n"), 1);
  assert.equal(count("const x = 1; // \u{1F680} fast\n"), 1);
});

test("allows_plain_why_comments_and_slop_words_inside_strings", () => {
  assert.equal(count("// Retry only on 5xx: the vendor returns 429 for quota.\n"), 0);
  assert.equal(count('const t = "// ===== not a comment =====";\n'), 0);
  assert.equal(count("// endpoint is public\n"), 0);
});

test("sees_directives_and_slop_inside_a_multi_line_block_comment", () => {
  assert.equal(count("/*\n @ts-ignore\n*/\nfoo();\n"), 1);
  assert.equal(count("/*\n * =====================\n */\n"), 1);
  assert.equal(count("/*\n eslint-disable\n*/\n"), 1);
});

test("code_inside_a_block_comment_is_not_code_and_code_after_it_is", () => {
  assert.equal(count("/*\n const x = data as any;\n*/\n"), 0);
  assert.equal(count("/*\n note\n*/ const y = data as any;\n"), 1);
});
