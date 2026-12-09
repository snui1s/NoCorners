# UX Principles

Rules 31–49, continuing the [craft guidelines](craft-guidelines.md). They cover what the user sees first, how much they must think, and how the interface talks back. Rules marked *guideline* cannot be checked exactly; use them as a direction, not a pass/fail test.

## Part 6: Hierarchy & Focal Point

31. **One Primary Action per View:**
    * A screen, dialog or card has at most one primary button (filled, accent colour). Other actions are secondary (outline or subtle fill) or tertiary (text only).

32. **The Squint Test:**
    * Blur the screen: the most important element must still stand out first.
    * Build hierarchy from size, weight and contrast together. Never from colour alone.

33. **Type Scale & Weights:**
    * The page title (H1 or display) is at least `2x`–`2.5x` the body size.
    * Use at most 3 font weights on a page (for example `400`, `500`, `600`).

34. **Leading the Eye** *(guideline)*:
    * Reading and data pages follow an F-pattern: content and actions aligned left.
    * Product landing pages (rule 60) follow a Z-pattern across the whole page: the hero first, the closing section (rule 59) ending on the call to action. Inside the hero, rule 56 sets where the headline and the primary button go. Another direction sets its own order.
    * Lead the eye with whitespace and alignment, not with decorative arrows.

## Part 7: Cognitive Load & Decisions

35. **Hick's Law:**
    * Top navigation and action menus have 5–7 items at most. With more, group them or move the rest behind a "More" menu.

36. **Chunking:**
    * Split long forms into steps of 3–4 fields, or into groups with a heading and whitespace between them.
    * Inside a container, group with whitespace, not with borders. At most one level of bordered container; no card inside a card. Separating the container itself from the page is rule 44.
    * A card is for something that can be pressed, that floats, or that is a separate unit of data. Everything else sits on the page, grouped by whitespace or a hairline divider.

37. **Progressive Disclosure:**
    * Show what most users need now. Put advanced settings and rare details behind an "Advanced" toggle or an accordion.

38. **Smart Defaults:**
    * Preselect the safest and most common option to save clicks.
    * Never preselect an option that costs money, shares data or subscribes the user.

## Part 8: Ergonomics & Interaction

39. **Fitts's Law:**
    * Every touch target is at least `44x44px` (rule 28).
    * Put actions used in sequence close together, for example "Next" right below the last field.
    * Keep destructive actions (Delete, Reset) away from the confirm or primary button, and style them differently.

40. **Doherty Threshold (400ms):**
    * Every input gets visible feedback within `400ms`. Show the pressed or pending state on the button at once.
    * When content takes longer, show a skeleton that matches it (rule 29), never a frozen screen. Long tasks show progress.

41. **Jakob's Law:**
    * Follow the conventions users know: the logo top left and linking home, account and profile top right, search as a field with a magnifier icon, links that look like links.
    * Keep novelty for the hero and brand identity, not for navigation or forms.

## Part 9: Colour Architecture & Surfaces

42. **60-30-10** *(guideline)*:
    * About 60% neutral surface (`--bg`), 30% secondary surfaces (cards, sidebars, dividers), 10% accent (`--brand`).
    * Spend the accent on the primary action and the main focal point only.

43. **Semantic Colour Isolation:**
    * Status tokens (`--bad`, `--ok`, `--warn`) are for system state only. Never use them for decoration or for the primary button.
    * If the brand hue is red, green or orange, keep the status token a clearly different shade, and always pair status with an icon or text.

44. **Elevation by Surface, Not Heavy Shadow:**
    * Light mode: the page background (`--bg`) is slightly darker or tinted against the card surface (`--surface`), plus a hairline border (rule 22). A faint layered shadow (rule 25) only on floating layers such as dropdowns, dialogs and toasts; not on cards.
    * Dark mode: higher layers are slightly lighter (rule 26).
    * All values come from tokens; never write hex values in a component ([tokens](tokens.md)).

## Part 10: States & Error Prevention

45. **Design All Five States:**
    * Every component that loads data or takes input has five states, not only the ideal one:
      1. **Ideal:** normal data.
      2. **Empty:** a short explanation and an action to start (a light illustration is optional).
      3. **Loading:** a skeleton the size of the real content (rules 29, 30).
      4. **Partial / edge:** long text uses `truncate` or `line-clamp` with the full text still reachable (Thai needs room for its marks, see [thai-text](thai-text.md)); numbers in the millions fit their column; images have a fallback; one item and many items both look right.
      5. **Error:** what went wrong and how to fix it, with a retry action, announced with `role="alert"`.

46. **Prevent Errors Before Reporting Them:**
    * Constrain input: the right `type` and `inputmode`, pickers where the format is strict.
    * Validate a field when the user leaves it (on blur), not on every keystroke and not only on submit.
    * Keep the submit button enabled. On submit with errors, show them and move focus to the first invalid field. A disabled button does not say what is missing, and keyboard and screen reader users skip it.
    * Disable submit only while the request is pending, to prevent double submits.

47. **Undo Over Confirm:**
    * Reversible actions (removing an item, archiving) happen at once, followed by a toast with "Undo" for about 5 seconds. Pause the timer while the toast is hovered or focused; announce it with `role="status"`.
    * Undo needs backend support: a soft delete or a delayed commit.
    * Keep the confirm dialog for actions that cannot be undone (deleting a project permanently). Say what will be lost, and label the button with the action ("Delete project").

## Part 11: Microcopy & Scannability

48. **Action-Oriented Labels:**
    * A button names its result: "Save changes", "Create project". Not "OK", "Submit", "Yes", "Get Started" or "Learn More".
    * A marketing headline says what the product does, for whom, with a concrete noun or number. "Build the future of work" and "Scale without limits" say nothing.

49. **Front-Load Text:**
    * Put the key words first in headings, labels, list items and error messages. Readers scan the first two or three words of each line ("Password too short", not "The password you entered is too short").
