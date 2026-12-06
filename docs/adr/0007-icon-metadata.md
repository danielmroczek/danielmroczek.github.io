# Icon metadata in generated favicons

Favicon Creator emits a `<metadata>` element as the first child of the root
`<svg>` in every generated favicon. The element contains namespaced XML
children (`fc:` prefix, namespace `https://danielmroczek.github.io/favicon-creator`)
with icon genesis and edit-state information.

### Always-emitted fields

These 5 elements appear in every favicon regardless of value:

| Element | Example | Notes |
|---------|---------|-------|
| `fc:iconFamily` | `lucide` | `"tabler"` for the Tabler family (Iconify collection JSON loaded from jsDelivr); `"custom"` for SVG uploads; empty if unknown |
| `fc:iconName` | `arrow-right` | kebab-case; empty if unknown |
| `fc:gradientStart` | `#3b82f6` | hex colour |
| `fc:gradientEnd` | `#1d4ed8` | hex colour |
| `fc:iconColor` | `#ffffff` | hex colour |

### Conditional fields (emitted only when non-default)

These 8 elements appear only when their value differs from the UI default:

| Element | Default | Example |
|---------|---------|--------|
| `fc:gradientAngle` | 0 | `90` |
| `fc:borderRadius` | 4 | `8` |
| `fc:strokeWidth` | 2 | `1.5` |
| `fc:strokeLinecap` | `round` | `square` |
| `fc:iconX` | 0 | `2` |
| `fc:iconY` | 0 | `6` |
| `fc:iconSize` | 24 | `20` |
| `fc:iconRotation` | 0 | `45` |

(`fc:absoluteStrokeWidth` was removed in 2026-10: stroke width became
ALWAYS absolute — the separate toggle is gone.)

`fc:gradientAngle` uses user-facing degrees where **0° is the classic
diagonal top-left → bottom-right** (the default). Before 2026-10 the same
diagonal was the default and was displayed and recorded as `315` (the old
internals counted from a different zero point); the remap changed only the
NUMBERING, not the visuals — a favicon that stored `fc:gradientAngle` 315
pre-2026-10 and one that stores 90 post-2026-10 render different gradients.
Values emitted in metadata carry the user-facing meaning (rotation from the
TL→BR diagonal).

`fc:iconX`/`fc:iconY` are **offsets from the canvas center** (pixels,
−24..24): 0 means the icon is perfectly centered on the 32×32 canvas.
(Originally they were the icon's top-left corner position with default `4`;
changed in 2026-10 when the creator moved to center-based placement.)
`fc:iconSize` is the icon's **maximum on-canvas GEOMETRIC dimension** — the
measured bounding box of the artwork's path data is scaled so its longer side
equals the slider value; non-square custom uploads keep their aspect ratio
around the center (Lucide/Tabler are square in a 24×24 basis, so for them this
equals the rendered edge length). The contract measures path geometry: stroke
ink (round/square linecaps, thick strokes on tiny glyphs) can extend up to
half a stroke width past the box and is not part of the fit. When artwork
cannot be measured (no subpaths or degenerate geometry), the declared
`viewBox` is the fit target instead.

### Example (all defaults)

```xml
<metadata xmlns:fc="https://danielmroczek.github.io/favicon-creator">
  <fc:iconFamily>lucide</fc:iconFamily>
  <fc:iconName>arrow-right</fc:iconName>
  <fc:gradientStart>#3b82f6</fc:gradientStart>
  <fc:gradientEnd>#1d4ed8</fc:gradientEnd>
  <fc:iconColor>#ffffff</fc:iconColor>
</metadata>
```

### Example (non-default rotation and icon size)

```xml
<metadata xmlns:fc="https://danielmroczek.github.io/favicon-creator">
  <fc:iconFamily>lucide</fc:iconFamily>
  <fc:iconName>arrow-right</fc:iconName>
  <fc:gradientStart>#3b82f6</fc:gradientStart>
  <fc:gradientEnd>#1d4ed8</fc:gradientEnd>
  <fc:iconColor>#ffffff</fc:iconColor>
  <fc:iconSize>20</fc:iconSize>
  <fc:iconRotation>45</fc:iconRotation>
</metadata>
```

Unknown values use empty elements (e.g. `<fc:iconName></fc:iconName>` for a
custom SVG upload; `iconFamily` is `"custom"` in that case).

## Tabler family (2026-10)

Favicon Creator's second icon family is **Tabler**
(`iconFamily: "tabler"`), served from the full Iconify collection JSON
(`@iconify-json/tabler`) fetched once from jsDelivr at startup — the same
"load everything into memory, render synchronously" pattern as the bundled
Lucide UMD. (An earlier per-icon Iconify API fetch design was replaced by
this before any release; it was dropped after hitting the API's Cloudflare
rate limits during normal browsing.) Decision
notes:

- `fc:iconName` stores the **bare** Tabler name (e.g. `heart`) — the outline
  thickness is NOT recorded; it comes from `fc:strokeWidth` at render time,
  which since 2026-10 is ALWAYS absolute (constant canvas thickness, the
  value written to the output as-is; the former relative-scaling mode and
  separate `fc:absoluteStrokeWidth` toggle were removed). Tabler markup is
  stroke-based with `stroke-width="2"` in a 24×24 viewBox, so recording the
  weight separately would duplicate information that can drift.
- Tabler source SVGs use a 24×24 viewBox — the SAME basis as Lucide — so no
  normalization is needed; the canonical rendering contract (ADR 0004) is
  unchanged and the checker needs no update.
- (Rejected before shipping: a Phosphor family integration was prototyped,
  but its fill-baked contours ignored the Stroke Width slider; it was
  replaced by Tabler before any release and never merged to main.)

## Context

The canonical favicon format (ADR 0003/0004) defines a rendered contract
(32×32 canvas, one gradient, one `id="icon"` marker) but carries no
provenance — you cannot tell from the SVG alone which icon library was used,
what the icon name is, or which colours were chosen. This metadata fills that
gap for favicons produced by Favicon Creator.

## Decision

Add `<metadata>` with namespaced XML children to the canonical output. The
element is optional in the format spec; the portfolio extractor ignores it
(removes it along with `<defs>`/`<style>`/wrapper). The checker tolerates it
by default (no violation patterns match `<metadata>`).

Five fields (icon provenance + colours) are always emitted. Eight additional
edit-state fields (gradient angle, border radius, stroke settings, icon
position/size/rotation) are emitted **only when non-default**. This keeps
metadata compact at defaults while capturing every tweak for future
"load back into the generator" functionality.

The metadata is **informational**: audit, provenance, and future tooling
use. It is NOT a round-trip contract — re-creating a favicon from
`<metadata>` alone requires the consumer to know the UI defaults (which
are documented in this ADR).

XML was chosen over a JSON blob inside `<metadata>` because SVG is an XML
format — mixing JSON into XML is visually and structurally jarring. Namespaced
XML elements keep the file consistent with its surrounding format and are
parseable by any XML toolchain without a secondary JSON parse step.

## Alternatives considered

- **`data-*` attributes on `<svg>`**: non-standard in SVG, less parseable
  than structured XML, one attribute per field.
- **JSON blob inside `<metadata>`**: mixes two serialization formats in one
  XML file — visually jarring and requires a secondary JSON parse step.
  XML elements keep the file consistent with its surrounding format.
- **No metadata**: status quo. Keeps the format minimal but loses provenance
  that is trivially available at generation time.
- **Full round-trip state, no conditional emit**: always emit every UI
  parameter. Rejected: much larger surface, most values are defaults for the
  common case, and the noise obscures what was actually customized.
  The conditional scheme keeps metadata compact at defaults while still
  capturing tweaks for future re-loading.
