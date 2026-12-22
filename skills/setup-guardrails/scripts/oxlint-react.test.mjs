// Needs an Oxlint toolchain: set OXLINT_DIR to a folder whose node_modules has oxlint and @oxlint/plugins
// at the same version (see assets/oxlint-react/README.md). Without it the suite fails loudly instead of skipping.
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const here = dirname(fileURLToPath(import.meta.url));
const pluginSource = resolve(here, "../assets/oxlint-react");
const toolchain = process.env.OXLINT_DIR;

function lint(fileName, code, colourOptions) {
  assert.ok(toolchain, "OXLINT_DIR must point at a folder containing node_modules/oxlint");
  const work = mkdtempSync(join(toolchain, "run-"));
  cpSync(pluginSource, join(work, "plugin"), { recursive: true });
  const config = {
    jsPlugins: [{ name: "anti-slop-react", specifier: "./plugin/index.ts" }],
    rules: {
      "anti-slop-react/no-hardcoded-colour-in-classname": colourOptions === undefined ? "error" : ["error", colourOptions],
      "anti-slop-react/no-fetch-in-effect": "error",
      "anti-slop-react/no-unneeded-use-client": "error",
    },
  };
  writeFileSync(join(work, "package.json"), JSON.stringify({ type: "module" }));
  writeFileSync(join(work, "oxlint.json"), JSON.stringify(config));
  mkdirSync(join(work, "src"));
  writeFileSync(join(work, "src", fileName), code);
  const bin = join(toolchain, "node_modules", ".bin", process.platform === "win32" ? "oxlint.cmd" : "oxlint");
  const run = spawnSync(bin, ["-c", "oxlint.json", "--format", "json", "src"], { cwd: work, encoding: "utf8", shell: true });
  const report = JSON.parse(run.stdout || '{"diagnostics":[]}');
  return report.diagnostics.map((d) => d.code ?? d.rule ?? "");
}

const has = (codes, rule) => codes.some((code) => code.includes(rule));

test("colour_rule_flags_arbitrary_hex_colour", () => {
  assert.ok(has(lint("a.tsx", 'export const A = () => <div className="bg-[#ff0000] p-2" />;\n'), "no-hardcoded-colour-in-classname"));
});

test("colour_rule_flags_arbitrary_rgb_and_radius", () => {
  assert.ok(has(lint("a.tsx", 'export const A = () => <div className="text-[rgb(1,2,3)]" />;\n'), "no-hardcoded-colour-in-classname"));
  assert.ok(has(lint("a.tsx", 'export const A = () => <div className="rounded-[7px]" />;\n'), "no-hardcoded-colour-in-classname"));
});

test("colour_rule_allows_token_classes_and_sizes", () => {
  const codes = lint("a.tsx", 'export const A = () => <div className="bg-brand w-[240px] text-ink" />;\n');
  assert.ok(!has(codes, "no-hardcoded-colour-in-classname"));
});

test("fetch_rule_flags_fetch_inside_use_effect", () => {
  const code = 'import { useEffect } from "react";\nexport function A() {\n  useEffect(() => {\n    fetch("/api/x");\n  }, []);\n  return null;\n}\n';
  assert.ok(has(lint("a.tsx", code), "no-fetch-in-effect"));
});

test("fetch_rule_allows_fetch_in_event_handler_and_api_client", () => {
  const code = 'import { useEffect } from "react";\nexport function A() {\n  useEffect(() => {\n    apiClient.get("/x");\n  }, []);\n  const save = () => fetch("/api/x");\n  return <button onClick={save} />;\n}\n';
  assert.ok(!has(lint("a.tsx", code), "no-fetch-in-effect"));
});

test("use_client_rule_flags_static_component", () => {
  assert.ok(has(lint("a.tsx", '"use client";\nexport const A = () => <p>hi</p>;\n'), "no-unneeded-use-client"));
});

test("use_client_rule_allows_hooks_handlers_and_browser_apis", () => {
  const hook = '"use client";\nimport { useState } from "react";\nexport function A() { const [n] = useState(0); return <p>{n}</p>; }\n';
  const handler = '"use client";\nexport const B = () => <button onClick={() => {}} />;\n';
  const browser = '"use client";\nexport const C = () => <p>{window.innerWidth}</p>;\n';
  for (const code of [hook, handler, browser]) {
    assert.ok(!has(lint("a.tsx", code), "no-unneeded-use-client"));
  }
});

test("use_client_rule_ignores_files_without_the_directive", () => {
  assert.ok(!has(lint("a.tsx", "export const A = () => <p>hi</p>;\n"), "no-unneeded-use-client"));
});

test("colour_rule_allows_values_built_from_css_variables_and_circular_radii", () => {
  const code = 'export const A = () => <div className="bg-[color-mix(in_srgb,var(--bad)_10%,transparent)] rounded-[50%] rounded-[999px]" />;\n';
  assert.ok(!has(lint("a.tsx", code), "no-hardcoded-colour-in-classname"));
});

test("use_client_rule_allows_create_context_and_member_component_wrappers", () => {
  const context = '"use client";\nimport { createContext } from "react";\nexport const Ctx = createContext(null);\n';
  const wrapper = '"use client";\nimport { motion } from "framer-motion";\nexport const A = () => <motion.div animate={{ opacity: 1 }} />;\n';
  for (const code of [context, wrapper]) {
    assert.ok(!has(lint("a.tsx", code), "no-unneeded-use-client"));
  }
});

test("colour_rule_flags_typed_values_and_arbitrary_properties", () => {
  for (const cls of ["[color:#ff0000]", "bg-[color:#fff]", "[background-color:rgb(1,2,3)]", "hover:[border-color:#333]"]) {
    assert.ok(has(lint("a.tsx", `export const A = () => <div className="${cls}" />;\n`), "no-hardcoded-colour-in-classname"), cls);
  }
});

test("colour_rule_allows_arbitrary_properties_that_read_a_variable", () => {
  const codes = lint("a.tsx", 'export const A = () => <div className="[color:var(--ink)] bg-[color:var(--surface)]" />;\n');
  assert.ok(!has(codes, "no-hardcoded-colour-in-classname"));
});

test("colour_rule_flags_literal_colours_in_the_style_prop", () => {
  for (const value of ['"#ff0000"', '"rgb(1, 2, 3)"', "`hsl(0 0% 50%)`", '"oklch(0.7 0.1 200)"']) {
    const code = `export const A = () => <div style={{ color: ${value} }} />;\n`;
    assert.ok(has(lint("a.tsx", code), "no-hardcoded-colour-in-classname"), value);
  }
});

test("colour_rule_allows_style_values_that_read_a_variable_or_are_not_colours", () => {
  const code = 'export const A = () => <div style={{ color: "var(--ink)", background: "color-mix(in srgb, var(--bad) 10%, transparent)", width: "100%", gridArea: "a" }} />;\n';
  assert.ok(!has(lint("a.tsx", code), "no-hardcoded-colour-in-classname"));
});

test("palette_classes_pass_by_default_and_fail_when_the_option_is_on", () => {
  const code = 'export const A = () => <div className="bg-red-500 text-slate-900" />;\n';
  assert.ok(!has(lint("a.tsx", code), "no-hardcoded-colour-in-classname"));
  assert.ok(has(lint("a.tsx", code, { forbidPalette: true }), "no-hardcoded-colour-in-classname"));
});

/** Lints with the built-in rules of the config block projects are told to copy, without the plugins that need installing. */
function lintWithReferenceConfig(code) {
  assert.ok(toolchain, "OXLINT_DIR must point at a folder containing node_modules/oxlint");
  const reference = readFileSync(resolve(here, "../references/frontend-oxlint-config.md"), "utf8");
  const config = JSON.parse(/## Config\s+```json\s+([\s\S]*?)```/.exec(reference)[1]);
  const builtIn = ([name]) => !name.startsWith("anti-slop");
  const withoutPlugins = (rules) => Object.fromEntries(Object.entries(rules).filter(builtIn));
  const work = mkdtempSync(join(toolchain, "run-"));
  writeFileSync(
    join(work, "oxlint.json"),
    JSON.stringify({ plugins: config.plugins, rules: withoutPlugins(config.rules) }),
  );
  writeFileSync(join(work, "a.tsx"), code);
  const bin = join(toolchain, "node_modules", ".bin", process.platform === "win32" ? "oxlint.cmd" : "oxlint");
  const run = spawnSync(bin, ["-c", "oxlint.json", "--format", "json", "a.tsx"], { cwd: work, encoding: "utf8", shell: true });
  return JSON.parse(run.stdout).diagnostics.map((d) => d.code ?? "");
}

test("reference_config_flags_an_image_without_alt_and_allows_a_decorative_one", () => {
  const next = 'import Image from "next/image";\n';
  assert.ok(has(lintWithReferenceConfig('export const A = () => <img src="/a.png" />;\n'), "alt-text"));
  assert.ok(has(lintWithReferenceConfig(`${next}export const A = () => <Image src="/a.png" width={1} height={1} />;\n`), "alt-text"));
  assert.ok(!has(lintWithReferenceConfig('export const A = () => <img src="/a.png" alt="" />;\n'), "alt-text"));
  assert.ok(!has(lintWithReferenceConfig(`${next}export const A = () => <Image src="/a.png" alt="Sales doubled" width={1} height={1} />;\n`), "alt-text"));
});
