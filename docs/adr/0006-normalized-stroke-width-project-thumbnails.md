# Normalized stroke width for project thumbnails

Favicons are designed at 32×32, but the portfolio renders `iconSvg` at 128×128
(`.thumb__icon`), a 4× upscale. Each favicon declares its own `stroke-width`
(1.5 / 2 / 2.2 / 2.18…), inherited from whatever the source SVG used. On tiles,
icons next to each other visibly disagree about stroke weight — Next Track's
2.2 ring looked far bolder than Map Grid's 1.5 grid, and the 2.0/2.2 cluster
read as "thick marker lines" once upscaled 4×.

The generator now rewrites `stroke-width` on every stroked shape to one flat
target value during favicon extraction, so all icons in `projects.json` share a
consistent stroke weight.

Design decisions:

- **Flat target, not proportional.** The rewrite is a plain substitution:
  every `stroke-width` in the extracted icon becomes `target` (= 1.5, in units
  of the 32px canvas), whether declared as a presentation attribute or inside
  an inline `style="…"`. Nested `<svg>` wrappers can scale the artwork, and that
  scale multiplies the rendered stroke — so the shape-level value is divided by
  the wrapper scale (`target / scale`) to keep one *rendered* weight across the
  grid. A proportional scheme (`target × iconBBox/32`) was
  tested and rejected: choice (a) chosen for simplicity, and candidate (b)'s
  output (0.56–1.03) read consistently *too thin* at 128px. When (a) showed
  good uniformity on the real grid, the extra machinery lost its purpose. If a
  future project ships a very small drawing in the canvas (Drum Synth occupies
  only 12/32 units), (b) remains the documented fallback.
- **Target 1.5, tuned in `config.json`.** Config block
  `"strokeNormalization": { "enabled": true, "target": 1.5 }` — changing value
  or switching off requires no code edit. 1.2 was tested (too thin: bolt and
  flag icons lost presence), 2.0 was tested (too heavy: keyboard details and
  rings clogged up); 1.5 kept detail and rendered every tested icon with the
  same perceived weight. The value is 1.5 on purpose: with target 1.5 the warp
  is minimal — exactly one existing favicon already used that weight.
- **Per-project escape hatch.** `overrides.<repo>.strokeNormalize: false`
  leaves a favicon untouched (skip list keyed by repo name — the same key
  `overrides` uses), for icons
  whose stroke is intentionally expressive. Curated `overrides.iconSvg` entries
  still win over extraction, as before (the override replaces the extracted
  markup entirely, including any normalization).
- **Fill-only icons never touched.** Normalization runs only when extracted
  content contains a stroked shape (`stroke="..."`, not `none`). Icons built
  from fills alone have no stroke to normalize — the rule is structural, not a
  heuristic list.
- **Rewrite at extraction, no trace of the old value.** `projects.json` only
  carries the normalized value. If regeneration is needed, favicons are read
  again from the source repos; the generator never round-trips the previous
  output.
- **Where it lives.** `scripts/lib/favicon.mjs`
  (`strokeNormalizationDefaults` — exported defaults; enforced inside
  `extractIconSvg`, after inherited stroke attributes are resolved and
  propagated, since shapes may receive stroke only there). Both
  `scripts/generate.mjs` (full pipeline) and `scripts/favicons.mjs
  --extract-only` honor the config, including the per-repo skip list.

Rejected alternatives: normalize at render time in `index.html`/`script.js`
(data stays wrong; favicon-creator's canonical format treats the portfolio as
a derived artifact, so consistency belongs upstream of it); SVG-level `vector-effect`
or CSS overrides (thum cards use `x-html`, and inline <style> is banned by the
canonical favicon format anyway); bucketing to thin/medium/thick classes (no
real need — the grid looks uniform with a single value).
