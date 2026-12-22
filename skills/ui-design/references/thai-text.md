# Thai text

Set-up for a Thai or mixed Thai and English interface. These are not numbered rules; where a numbered rule gives a Latin value, this file gives the Thai one.

## Language and fonts

- Set `lang="th"` on the document, and on Thai text inside a page in another language. The browser then breaks Thai words with its dictionary and picks a Thai font.
- Load fonts through `next/font`, with the `thai` subset (Noto Sans Thai, Sarabun and IBM Plex Sans Thai all list it), so users do not call a third party at runtime.
- Thai designs are **looped** (มีหัว) or **loopless** (ไม่มีหัว). Sarabun, IBM Plex Sans Thai Looped and Noto Sans Thai Looped are looped. Noto Sans Thai and IBM Plex Sans Thai are loopless; Google describes Noto Sans Thai as mainly suited to headlines, packaging and advertising.
- For the editorial direction (rule 60) a Thai serif is needed. Noto Serif Thai, Taviraj, Pridi and Trirong list the `thai` subset, and all four are looped. Pair one with the Latin serif display font; a Latin-only serif leaves the Thai in a system font.
- A monospace font carries numbers, code and timestamps, so it needs no Thai glyphs: Thai set in it falls back to the body font. Google Fonts has no monospace family with a `thai` subset, so do not look for one.
- In a new project, use a looped font for long reading, and a loopless one for headings, buttons and short UI labels. An existing project keeps its fonts (rule 50). Keep one design per role: do not mix looped and loopless in one paragraph.
- When a Latin font and a Thai font sit side by side, check that they look the same size. If not, `size-adjust` scales a font's glyphs and metrics so fonts at the same `font-size` match. `next/font/local` can set it through its `declarations` option; `next/font/google` writes the `@font-face` itself and takes no such option, so there set a `font-size` on the Thai text instead.

## Line height

Rule 11's Latin values (1.3–1.5 for body) are too tight for Thai. Thai stacks vowels and tone marks above and below the line, and in the worst case, a tall consonant with a vowel and a tone mark above, next to a descender with a lower vowel, they take 1.4em to 1.8em depending on the font. Measured on the regular weight, tallest mark to lowest mark:

| Font | Tallest stack | hhea line height (browsers may differ) |
|---|---|---|
| Noto Sans Thai | 1.44em | 1.51 |
| Noto Sans Thai Looped | 1.57em | 1.60 |
| IBM Plex Sans Thai | 1.50em | 1.65 |
| IBM Plex Sans Thai Looped | 1.67em | 1.65 |
| Sarabun | 1.78em | 1.30 |
| Noto Serif Thai | 1.53em | 1.60 |
| Taviraj | 1.61em | 1.71 |
| Pridi | 1.47em | 1.55 |
| Trirong | 1.60em | 1.73 |

- Body text: start at about `1.6` for a loopless font and `1.7` for a looped one, and look at real text with stacked marks before you settle. Only the worst case touches (the tallest mark directly above the deepest one), so the table value is the line height at which that font never touches. Sarabun needs the most room of the fonts here (1.78em): use `1.8` for it where marks must never touch. Its own default of 1.3 is far below that.
- Headings: about `1.3` on one line, `1.4` or more when they wrap.
- Check tone marks and lower vowels are not clipped or touching on the lines above and below, and not cut by `overflow: hidden` or `truncate`.

## Wrapping, case and symbols

- On headings that wrap, use `text-wrap: balance` so one word does not sit alone on the last line. On long paragraphs, `text-wrap: pretty` (slower, so only for longer text). A browser that does not know the value wraps as usual.
- Thai has no uppercase and takes no letter-spacing (rule 53). Small labels stay at body size.
- A symbol such as `↗` or `→` may be missing from a Thai font and fall back to another font. Check it, or use an icon.

## Checklist

Check only what this change touched. Mark each line pass, fixed, or not applicable; a line you could not check (it needs a browser or a real phone) is "not checked", never a pass. Report as [SKILL.md](../SKILL.md) says.

- [ ] `lang="th"` is set on the document, or on the Thai text inside another language.
- [ ] The font has the `thai` subset and loads through `next/font`.
- [ ] Looped and loopless fonts are not mixed in one paragraph.
- [ ] Latin and Thai side by side look the same size.
- [ ] Body line height is about 1.6 (loopless) or 1.7 (looped); headings that wrap are 1.4 or more.
- [ ] Tone marks and lower vowels do not touch other lines and are not cut by `truncate` or `overflow: hidden`.
- [ ] Wrapping headings use `text-wrap: balance`.
- [ ] Thai has no letter-spacing or uppercase styling, and small labels stay at body size.
- [ ] Symbols such as `→` exist in the font, or an icon is used.
