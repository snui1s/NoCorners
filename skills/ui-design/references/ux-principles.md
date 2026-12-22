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
    * Font sizes come from the type scale. Headings of the same level are the same size on every section of the page, and two sizes that differ by only a few pixels (56, 54 and 52) read as a mistake: use one, or make the step clear.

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
    * On a phone, the main action of a long screen or a form flow stays within thumb reach: at the bottom of the screen, not only in a top corner. A bar fixed there respects the safe area (rule 89) and never covers the last line of content.

40. **Doherty Threshold (400ms):**
    * Every input gets visible feedback within `400ms`. Show the pressed or pending state on the button at once.
    * When content takes longer, show a skeleton that matches it (rule 29), never a frozen screen. Long tasks show progress.

41. **Jakob's Law:**
    * Follow the conventions users know: the logo top left and linking home, account and profile top right, search as a field with a magnifier icon, links that look like links.
    * Show where the user is. The navigation item of the current page looks different by more than colour and carries `aria-current="page"`. A site three or more levels deep also has breadcrumbs, as an ordered list in a `<nav aria-label="Breadcrumb">`.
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

## Checklist

Check only what this change touched. Mark each line pass, fixed, or not applicable; a line you could not check (it needs a browser or a real phone) is "not checked", never a pass. Report as [SKILL.md](../SKILL.md) says.

- [ ] **31** At most one primary button per screen, dialog or card.
- [ ] **32** With the screen blurred, the most important element still stands out.
- [ ] **33** The title is at least twice the body size; at most 3 weights; same-level headings are one size, with no near-equal sizes.
- [ ] **34** The layout follows how the page is read: F for reading and data, Z for a product landing page.
- [ ] **35** Menus and top navigation have 5–7 items at most.
- [ ] **36** Long forms are split into groups of 3–4 fields; no card inside a card.
- [ ] **37** Advanced and rare settings are folded away.
- [ ] **38** The safest common option is preselected; nothing that costs, shares or subscribes is.
- [ ] **39** Actions used in sequence are close; destructive ones are apart; on a phone the main action is within thumb reach.
- [ ] **40** Every input shows a response within 400ms.
- [ ] **41** Logo, account, search and links are where users expect them; the current page is marked with `aria-current="page"`.
- [ ] **42** The accent colour is only on the main action and focal point.
- [ ] **43** Status colours mean status only, always with an icon or text.
- [ ] **44** Layers are separated by surface and a hairline, not by heavy shadow.
- [ ] **45** Every data or input component has all five states: ideal, empty, loading, edge, error.
- [ ] **46** Inputs have the right type, validate on blur, and submit stays enabled except while pending.
- [ ] **47** What can be undone offers Undo; only what cannot be undone asks to confirm.
- [ ] **48** Buttons name their result; headlines say what the product does.
- [ ] **49** Key words come first in headings, labels and errors.
