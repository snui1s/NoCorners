# Testing

Use Vitest and Testing Library. Test what a person sees and does.

## Query by role and label

```tsx
render(<AddMenu />);
const plus = screen.getByRole("button", { name: "เพิ่มเอกสาร" });
expect(plus).toHaveAttribute("aria-expanded", "false");
fireEvent.click(plus);
expect(screen.getByRole("link", { name: "Upload" })).toHaveFocus();
```

(Example from a real project.) If a test cannot find an element by role and accessible name, the component is not accessible; fix the component, not the query.

## Rules

- Do not select by class name or test id unless nothing accessible exists.
- Assert on visible results and focus, not on internal state or how many times a function ran.
- Fake only the network edge. Do not mock your own modules (the `no-module-mocking` rule forbids it outside test files); pass the dependency in or fake the API client boundary.
- Test keyboard behaviour for menus and dialogs: Escape closes, focus returns, Tab stays inside a modal.
- Cover loading, empty, error and success states for a data component.
- A bug fix starts with a failing test that reproduces it.
- Test client validation functions as plain functions with many inputs.
- Run the whole project check before calling work done: format, type check, lint, tests.

## Touch target size (end-to-end)

jsdom has no layout, so target size is checked in a real browser with Playwright, at a phone width, on each main page:

```ts
import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 360, height: 800 } });

for (const path of ["/", "/inbox", "/settings"]) {
  test(`touch targets on ${path} are at least 44x44px`, async ({ page }) => {
    await page.goto(path);
    // Links inside running text are exempt (WCAG 2.5.8 inline exception).
    const controls = page.locator("button, [role=button], select, input:not([type=hidden]), nav a, a[role=button]");
    for (const control of await controls.all()) {
      const box = await control.boundingBox();
      if (box === null) continue;
      expect.soft(box.width, await control.evaluate((el) => el.outerHTML.slice(0, 80))).toBeGreaterThanOrEqual(44);
      expect.soft(box.height).toBeGreaterThanOrEqual(44);
    }
  });
}
```

`boundingBox()` measures the element, not a `::after` hit area. Give small controls their size with padding or `min-h-11 min-w-11` so this test can see it.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](../../no-shortcuts/references/scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] Elements are found by role and name.
- [ ] Asserts look at what a person sees, and at focus.
- [ ] Only the network edge is faked.
- [ ] Menus and dialogs are tested from the keyboard: Escape, focus return, Tab.
- [ ] Loading, empty, error and success are covered.
- [ ] A bug fix has a test that failed first.
- [ ] Touch targets were measured in a real browser at 360px, or reported as not measured.
- [ ] Format, types, lint and tests all pass.
