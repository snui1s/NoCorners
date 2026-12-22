# Comment slop: what to delete and what to keep

A comment earns its place only by telling the reader something the code does not show. Generic, decorative or over-long comments read as machine-written and bury the ones that matter. Adapted from the `antislop-code` skill; see [comments.md](comments.md) for good and bad examples of the why-not-what rule.

## Scope: two situations

- **Writing or changing code.** If a comment would excuse a hack or a workaround, fix or rename the code instead (see the main rules). Delete comments that stopped being true.
- **Asked only to clean up comments.** Change comments only. Never touch executable code, identifiers, imports, formatting or logic. When in doubt, leave the code alone and say what you noticed.

## Delete these

| Pattern | Example | Instead |
|---|---|---|
| Decorative separators, ALL CAPS banners, box drawing | `// ===== Auth =====`, `/* ---- ROUTES ---- */` | One plain line, or nothing |
| Restating the next line or declaration | `// Initialize count` above `let count = 0` | Nothing |
| Step narration | `// Step 1: validate`, `// First...`, `// Finally...` | Nothing. If the flow is hard to follow, restructure the code |
| Empty labels | `// Main logic`, `// Helper function`, `// Error handling`, `// Note: this is important` | Nothing, unless the label states a specific fact |
| Vague TODOs | `// TODO: improve this`, `// Add more validation` | Nothing. A TODO is allowed only with a task id and what to do |
| Signature echo | `@param price The price.` on `price` | Nothing; keep docs that explain rules, edge cases, side effects, limits |
| Decorative emoji | `// ✅ Validation`, `// 🚀 Fast path` | Plain words or nothing |
| End markers | `} // end if`, `# End of function` | Nothing |
| One comment per line | `// Loop items`, `// Get item`, `// Return result` | At most one comment per logical block, usually none |
| Stiff or loud wording | "This function is responsible for validating..." | A short sentence-case line |

## Keep these

Never remove a comment that explains: business intent, an architectural decision, a security consideration, a performance trade-off, concurrency behaviour, a protocol detail, an API contract, a workaround, an edge case or assumption, or a licence or legal notice.

Also never remove what a tool requires:

- `SAFETY:` before a type assertion, and the reason after a lint disable (`-- reason`). Lint fails without them.
- A `@ts-expect-error` description.
- A task id on a TODO.

A reference to something outside the code stays when it is the reason for the code: a spec, an ADR number, a vendor quirk. Drop issue numbers and version history that only tell a story.

## Length

Keep a comment to one line; two only when the second carries a new fact, never three. A workaround note is one line about the constraint (the platform trap, the silent failure, the protocol rule), not a paragraph with the history and a chain of "because". Value is not a licence to run long.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](scope-and-done.md#report-the-checklists) says.

- [ ] Every comment adds something the code does not show.
- [ ] No separators, banners, emoji, end markers, step narration, empty labels, vague TODOs or signature echoes.
- [ ] At most one comment per logical block, each one line (two only for a second fact).
- [ ] Required annotations (`SAFETY:`, lint-disable reasons, TODO ids) are still present.
- [ ] In a comments-only task the code is unchanged.
