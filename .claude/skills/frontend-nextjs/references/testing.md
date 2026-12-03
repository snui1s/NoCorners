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
