# Design rules

The goal: it must not look vibe-coded or like a default template. Read this before any UI work.

## A. Fixed rules (always apply)

**Layout and shape**
- Fewer alignment lines: do not box everything. Use spacing and background shifts instead of borders and dividers. One main alignment axis per screen.
- Nothing scrolls sideways. Test at 320px. Wide content (tables, code) scrolls inside its own container.
- Use `svh` (and `dvh` where needed) instead of `vh`, so mobile pages do not jump when the browser bar moves.
- Never let button text wrap: `white-space: nowrap`, with a sensible min width. If space is tight, stack the buttons instead.

**Color and light**
- Each color's shades keep the same hue. Do not let the hue drift between light and dark variants. Build the palette from tokens (CSS variables), including neutrals tinted toward the brand hue.
- Use eased gradients (several stops that follow an ease curve), not plain linear two-stop gradients.
- Tint shadows on colored backgrounds: use a darker, transparent version of the background hue, not black.
- Show urgency in words and icons ("Open 9 days, overdue"), never red alone.

**Type**
- No thin weights on small text: use weight 400 or heavier below 18px.
- Code, IDs and numbers in a monospace font use slashed zeros (`font-variant-numeric: slashed-zero`, or a font whose zero is slashed). Verify in the browser.
- Hang opening quote marks outside the text block (`hanging-punctuation`, with a small negative `text-indent` fallback).
- Highlighted text sticks out slightly past the text: a little horizontal padding with equal negative margin, and `box-decoration-break: clone`.

**Motion**
- Animate only `transform` and `opacity` so it stays at 24 fps or better on a mid-range phone. Test on a real one.
- When several overlapping elements fade, fade them as one group: put them in one wrapper and animate the wrapper's opacity (`isolation: isolate`), not each child.
- Respect `prefers-reduced-motion`.

**Accessibility**
- Never remove the focus ring. Use `:focus-visible` with a ring of at least 2px, offset, 3:1 contrast.
- Contrast and labels as in `docs/HARDENING_CHECKLIST.md`, section 5.

**Sharing**
- Add page title, description, Open Graph and Twitter tags, `theme-color`, and a 1200x630 preview image. The preview image should show a real board card, not a stock graphic.

**Design system**
- Use the project's design tokens only (colors, spacing, type scale, radius, shadows in one `tokens` file). If the team has an existing design system, put it in `docs/` and follow it first.

## B. Visual direction (proposed, to confirm)

Things to avoid: cream and orange palettes, italic serif headings, default grotesque (Inter, Roboto, Arial), generic dashboards, template card grids.

- **Type with character.** Headings in an expressive grotesque such as Bricolage Grotesque. Body in Atkinson Hyperlegible Next (made for readability, which helps accessibility). Both are open-licensed on Google Fonts. Self-host them to keep it fast.
- **One real subject instead of a dashboard.** The home page opens on one real photo from the college: a broken thing, shown big, with its live counter ("47 students reported this. Open 9 days."). The board is below, as a feed of the same kind of cards.
- **Depth in three layers.** Far: a soft, low-contrast shape of the campus building. Middle: the photo, sitting on a surface so it has something to stand on. Close: foreground labels and counters that move a little faster than the photo when scrolling. Build the layers with simple CSS or SVG, not heavy images, so it stays fast on slow data.
- **One light direction.** Light comes from the top left everywhere: shadows fall bottom right, highlights on top left edges.
- **A huge header that says what it does.** For example: "Report it. Count it. See it fixed." One line, very large.
- **One detail only this product has.** The before and after reveal: a draggable slider on fixed issues, with the number of days it stayed broken.
- **Movement that feeds the next section.** Each section's exit motion sets up the next section's entrance as you scroll (for example the photo slides up and becomes the first card of the board).
- **Palette.** One brand hue with tinted neutrals, in light and dark versions. The exact hue is to be confirmed.

Keep the working screens (report, HOD queue) plain and fast. The expressive parts belong on the home page and the issue page, not on forms.
