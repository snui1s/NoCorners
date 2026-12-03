# When a check fails

A lint, type or test failure is information about the code. Work through this order and stop at the first step that fixes it.

1. **Read the message.** Understand which rule fired and why the rule exists.
2. **Fix the code.** Change the code so it satisfies the rule. Rename, extract, narrow the type, validate at the boundary, handle the error.
3. **Check your assumption.** If the fix feels impossible, the design is often wrong (a function takes `unknown` because the caller never validated, a route imports a model because the service layer is missing). Fix the design.
4. **Stop and ask the user** if the rule is genuinely wrong for this case. Say: which rule, which file and line, why you think it does not apply, and what you would change. Do not disable it first and ask later.
5. **Only with the user's approval** may you add a suppression. The only allowed form carries the specific rule code and a reason:

   ```python
   value = compute()  # noqa: B008 -- FastAPI Depends() in defaults is the framework idiom
   ```

   ```ts
   // oxlint-disable-next-line anti-slop/no-runtime-typeof -- parsing an untyped webhook payload
   ```

   A bare `# noqa`, a bare `# type: ignore`, or `eslint-disable` for a whole file is never allowed.

## What never counts as a fix

- Adding the rule to an ignore list or lowering its severity
- Loosening `strict` or a tsconfig/mypy option
- Casting through `any` or `unknown` to silence an error
- Deleting or skipping the failing test
- Catching the exception and continuing

## What to tell the user

When you finish, report any check you could not satisfy by fixing code: the rule, the location, and the decision you need from them. Do not bury it.
