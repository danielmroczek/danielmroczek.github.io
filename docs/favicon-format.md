# Canonical favicon format

This portfolio extracts each project's card thumbnail (gradient background + white icon) from a
single SVG favicon served at a conventional URL (`href/favicon.svg`, or the repo root's
`favicon.svg`, or an explicit `favicon` override). To keep the extraction **simple and
predictable**, favicons should follow this canonical format. The extractor also accepts a few
allowed variations used by the portfolio's own well-known working favicons (see
[Allowed variations](#allowed-variations)).

The point is: **write favicons against this contract** rather than making the script smarter.
If a favicon renders wrong, fix the favicon — not the script.

## The format

An SVG, 32×32, with this structure:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <!-- OPTIONAL: machine-readable icon metadata (see rule 9) -->
  <metadata xmlns:fc="https://danielmroczek.github.io/favicon-creator">
    <fc:iconFamily>lucide</fc:iconFamily>
    <fc:iconName>arrow-right</fc:iconName>
    <fc:gradientStart>#33691e</fc:gradientStart>
    <fc:gradientEnd>#558b2f</fc:gradientEnd>
    <fc:iconColor>#fff</fc:iconColor>
  </metadata>

  <!-- OPTIONAL: one linear gradient for the card background -->
  <defs>
    <linearGradient id="gradient" x1="15%" y1="15%" x2="85%" y2="85%">
      <stop stop-color="#33691e"></stop>
      <stop offset="1" stop-color="#558b2f"></stop>
    </linearGradient>
  </defs>

  <!-- OPTIONAL but recommended: full-screen background rect using the gradient -->
  <rect width="32" height="32" rx="4" fill="url(#gradient)"></rect>

  <!-- THE ICON: one or more shapes, each with an explicit white color -->
  <path fill="#fff" d="M8 8h16v16H8z"/>
</svg>
```

### Rules

1. **Root `<svg>` is 32×32** (`width="32" height="32"` and, ideally, `viewBox="0 0 32 32"`).
2. **The gradient is optional.** Without it, the card falls back to a grey thumbnail; the icon
   still renders. If present, use exactly one `<linearGradient>` inside `<defs>`, referenced by
   a full-screen `<rect>`. Stop colors are plain hex values (no `var()`).
3. **Every icon shape has an explicit white color**, either:
   - `fill="#fff"` for filled shapes, **or**
   - `fill="none"` **plus** `stroke="#fff"` (with whatever `stroke-width`,
     `stroke-linecap`, `stroke-linejoin` the shape needs) for outlined shapes.
4. **No `<style>` blocks, no CSS classes, no `var(...)`, no `url(#...)`** on icon shapes.
   These reference things the extractor removes, so they either break or get blanked to white.
5. **No `style="..."` attributes.** CSS declarations must be written as presentation
   attributes directly on the element (`fill`, `stroke`, `stroke-width`, `stroke-linecap`,
   `stroke-linejoin`, `opacity`, ...). The extractor does not inline CSS, so anything that
   lives only in a `style` attribute is ignored.

   ```xml
   <!-- BAD -->
   <g style="fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round">
     <path d="M8 24 16 8l8 16"/>
   </g>

   <!-- GOOD -->
   <g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round">
     <path d="M8 24 16 8l8 16"/>
   </g>
   ```
6. **No `transform` attributes.** Draw the icon as plain shapes whose coordinates already fit
   the 32×32 canvas — bake any translation or scale directly into the path data. The extractor
   has to carry transforms around in a wrapping `<g>`, which adds another layer of indirection
   and is a common source of rendering surprises.

   ```xml
   <!-- BAD -->
   <g transform="translate(4,4) scale(1.5)"><path d="M7 3V0H9V3H7Z"/></g>

   <!-- GOOD -->
   <path fill="#fff" d="M14.5 8.5V4.5H17.5V8.5H14.5Z"/>
   ```
7. **No nested `<svg>`** — flatten the icon into plain `<path>`/`<circle>`/`<rect>`/etc. (This is
   a *recommendation*: the extractor still tolerates nesting, but it's the most common source of
   rendering surprises and should be avoided.)
8. **One thumbnail element marked `id="icon"`.** Ideally the icon is a single plain `<path>`
   (all coordinates baked in — no transform, no style, no external references); it should carry
   `id="icon"`. If the favicon includes extra artwork (brand marks, alternates), every unmarked
   shape is ignored by the extractor — **only the element with `id="icon"` becomes the portfolio
   thumbnail**. The marker must appear on exactly one element.

   ```xml
   <!-- GOOD: single canonical path -->
   <path id="icon" fill="#fff" d="M8 8h16v16H8z"/>

   <!-- GOOD: icon + extra unmarked artwork that the extractor ignores -->
   <path id="icon" fill="#fff" d="M6 14 12 6l6 8z"/>
   <path fill="#fff" opacity="0.25" d="M22 22h6v6h-6z"/>
   ```

   Without a marker the extractor falls back to its legacy heuristic (everything except the
   background rect and defs) so existing favicons keep working — but a marked `id="icon"`
   is the only way to be explicit about what shows up on the card.
9. **Optional `<metadata>` element.** A `<metadata>` child of the root `<svg>` may carry
   icon genesis info as namespaced XML elements (`fc:` prefix, namespace
   `https://danielmroczek.github.io/favicon-creator`). Five fields are always emitted
   (`iconFamily`, `iconName`, `gradientStart`, `gradientEnd`, `iconColor`). Eight
   additional edit-state fields (`gradientAngle`, `borderRadius`, `strokeWidth`,
   `strokeLinecap`, `iconX`, `iconY`, `iconSize`,
   `iconRotation`) are emitted only when they differ from the UI defaults
   (see ADR 0007 for the default table; `fc:absoluteStrokeWidth` was removed
   in 2026-10 when stroke width became always absolute; `fc:gradientAngle`
   uses user-facing degrees where 0° — the default — is the classic
   top-left → bottom-right diagonal). The extractor ignores
   `<metadata>` — it
   is purely informational (audit, provenance, future re-loading) and has no
   effect on rendering. If present, it should be the first child of `<svg>`,
   before `<defs>`.

## Allowed variations

The extractor still renders these today, and the portfolio's existing working favicons use them.
You don't have to rewrite a favicon that already renders correctly; these are listed so new
favicons don't accidentally rely on them:

- **Inherited `fill`/`stroke`** from a wrapping `<svg>`/`<g>` (e.g. `fill="none" stroke="#fff"`
  on the group, with plain shapes inside). This is how the lucide-style icons work.
- **Nested `<svg>`** with `x`/`y`/`width`/`height`/`viewBox` (the extractor flattens it).

These are accepted so existing working favicons are left untouched, but they're fragile — prefer
the canonical rules above for anything new.

## What the extractor does

Given a favicon it:

1. Reads the optional `<linearGradient>` and turns it into `gradientCSS`.
2. Removes `<defs>`, `<style>`, `<metadata>`, the background `<rect>`, and the outer `<svg>` wrapper.
3. **If an element with `id="icon"` exists, uses that element alone** (dropping the `id`,
   since `iconSvg` isn't used as a fragment in HTML). Otherwise keeps the remainder as-is.
4. Normalizes the remaining shape(s)' fill/stroke to white.
5. Emits the result as `iconSvg`.

If the favicon has **no gradient**, the icon is still extracted (the card just gets a grey
thumbnail). If extraction yields something it can't render safely (e.g. a shape whose fill
references a removed `<defs>`), the icon is dropped and the card shows the letter fallback.

## Checking a favicon

Favicon Creator (https://github.com/danielmroczek/favicon-creator) is the canonical authoring
tool: its downloads already satisfy this contract, including the single marked
`id="icon"` path with transforms baked into coordinates.

Use the checker to see whether a favicon meets the contract and what to fix:

```
node scripts/check-favicon.mjs path/to/favicon.svg
```

It lists violations and suggests concrete fixes. Run it on every favicon before changing it.
