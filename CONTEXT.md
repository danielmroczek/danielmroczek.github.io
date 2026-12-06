# Portfolio

The personal portfolio site. A single static GitHub Pages page whose project grid is
data-driven from a generated `projects.json`.

## Language

**Project**:
A showcased repository of the account owner, rendered as a card on the site. A project may or
may not have a deployed demo URL (`href`).
_Avoid_: Repo (only used for the raw GitHub source), card, tile

**Config**:
The `config.json` file that drives regeneration — the account owner, ignored projects,
overridden fields, and default sort.
_Avoid_: Settings, options

**Source project**:
A repository fetched from the GitHub account, before curation. Source projects are filtered,
sorted, and possibly overridden to become Projects.
_Avoid_: Raw repo, upstream project

**Curated project**:
A Project after the agent applies `overrides`. The distinction matters because a Project is both
a GitHub repo and a hand-tuned portfolio entry.
_Avoid_: Overridden project, final project

**Override**:
A per-source-project map in `config.json` that rewrites the curated project's fields (title,
description, tags, href, favicon location).
_Avoid_: Patch, edit

**Ignored project**:
A source project excluded from the output by exact repository name in `config.json`.
_Avoid_: Skip, blacklist, excluded

**Deployed project**:
A Project that has a live Pages site, giving it an `href` and a demo link.
_Avoid_: Hosted project, published project

**Repository-only project**:
A Project with no deployed site — shown as a card with a Repo link but no Demo link.
_Avoid_: Bare project, no-demo project

**Favicon data**:
The `gradientCSS` and `iconSvg` pair extracted from a project's SVG favicon and baked into
`projects.json`.
_Avoid_: Icon data, thumbnail

**Canonical favicon**:
A project favicon written against the contract in `docs/favicon-format.md` — 32×32, optional
gradient + background rect, and every icon shape carrying an explicit white `fill` or
`stroke="#fff"`, with no `<style>`/classes/`var()`/`url(#...)` and (ideally) no nested `<svg>`.
_Avoid_: Raw favicon, uncurated favicon

**Favicon contract**:
The documented rules that a canonical favicon must satisfy (see `docs/favicon-format.md`). The
extractor renders exactly what the contract describes; anything outside it is treated as a
favicon bug, not a script bug.
_Avoid_: Favicon spec, guidelines

**Icon Path**:
The single `<path id="icon">` element in a canonical favicon that becomes the card thumbnail.
Multi-shape icons are flattened into it as one element carrying all subpaths, with transforms
baked into its coordinates.
_Avoid_: Icon element, icon group, merged path

**Placeholder Gradient**:
A gradient the generator bakes into `projects.json` for a project whose favicon has none,
replacing the old grey fallback. Drawn by the Favicon Creator palette lib (loaded from
raw.githubusercontent.com, single canonical URL — ADR `0005`), seeded by the project's repo
URL and clamped to shades 400–900 so white card content stays legible.
Marked with a `placeholderGradient` flag, which also gates the first-letter fallback in the UI.
_Avoid_: Fallback gradient, default gradient, random background

**Normalized Stroke Width**:
The flat `stroke-width` (default `1.5`, tuned in `config.json` →
`strokeNormalization`) the generator bakes onto every stroked shape while
extracting favicon data, so card icons share one visual line weight at
thumbnail size (ADR `0006`). Fill-only icons and per-project
`strokeNormalize: false` overrides are left untouched.
_Avoid_: Stroke normalization config, thick/thin stroke tuning

**Icon Metadata**:
An optional `<metadata>` element in a canonical favicon carrying namespaced
XML children (`fc:` prefix) with icon genesis and edit-state information.
Five fields are always emitted (`iconFamily`, `iconName`, `gradientStart`,
`gradientEnd`, `iconColor`); eight conditional fields are emitted only when
non-default. Informational — not a round-trip contract (ADR `0007`).
_Avoid_: Favicon metadata, SVG metadata, icon info

