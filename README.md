# Daniel Mroczek's Personal Website

This repository contains the source code for my personal portfolio website, hosted on GitHub Pages.

## Address

Website is available here: [Daniel Mroczek's Portfolio](https://danielmroczek.github.io)

## Overview

This website serves as my personal portfolio, showcasing my work and projects.

The single-page site is built with [Pico.css 2](https://picocss.com) (loaded from CDN) and
[Alpine.js 3](https://alpinejs.dev) on a minimalist, class-light semantic HTML structure. The color
scheme follows the user's system preference automatically (light/dark via `prefers-color-scheme`), and
the accent color is customized through `--pico-primary-*` variables. All extra styles are layout-only
(grid, spacing, card hover); no component styles are overridden.

Projects are rendered into the grid by Alpine from `projects.json` (title,
description, href, repo, tags, gradientCSS, iconSvg). `projects.json` is **generated**, not
hand-edited and **not committed** — it is rebuilt from the live GitHub account on every site
deployment (see [Automated build & deploy](#automated-build--deploy)) and can be produced
locally with `node scripts/generate.mjs`. Each project
card displays a gradient thumbnail extracted from the project's SVG favicon — the gradient
background and icon are baked into `projects.json` at build time by the generator.
Projects whose favicon carries no gradient get a **placeholder gradient** instead: a colorful
Material palette pair drawn by the
[Favicon Creator palette lib](https://github.com/danielmroczek/favicon-creator/blob/main/docs/lib/palette-lib.js),
seeded from the repo URL (deterministic across regenerations) and clamped to shades 400–900 so
the white letter/icon always contrasts (see
[ADR 0005](docs/adr/0005-placeholder-gradients-shared-palette-lib.md)). Cards without a deployed
demo show only the Repo link (no Demo). Derived gradients carry a `placeholderGradient` flag;
the first-letter fallback shows only on such tiles — a gradient extracted from a real favicon
renders alone even when no icon was extracted.
The Alpine version is pinned via an
[import map](/index.html) in the HTML, and all application JS lives in [`script.js`](script.js), which
imports Alpine, fetches `projects.json`, and exposes a reactive project list with tag filtering.
A tag filter bar shows only tags shared by at least 2 projects; clicking a tag filters the grid,
and "All" resets it.
The [x-cloak](https://alpinejs.dev/directives/cloak) directive hides content until Alpine loads.

### Regenerating projects.json

`projects.json` is generated from [`config.json`](config.json) against the live GitHub account
by `scripts/generate.mjs`:

```
node scripts/generate.mjs
```

The generator:

1. Fetches all non-fork, non-archived repositories for the configured owner.
2. Excludes repos listed under `ignoredProjects`, plus the owner's own `<owner>.github.io`
   site and the special profile repo (named after the owner).
3. Resolves each repo's demo URL in order: curated `overrides.<repo>.href`, then the repo's
   declared "Homepage" link (primary source — also covers sites hosted elsewhere, e.g. a
   separate `<project>.github.io` account), then its GitHub Pages site; repos with none
   become repository-only cards.
4. Builds each project's tags from the repo's GitHub topics plus any curated `overrides`.
5. Downloads each project's `favicon.svg` and extracts the gradient + icon into `projects.json`,
  normalizing the stroke width of stroked shapes to one flat *rendered* line weight (wrapper
  scaling from nested SVGs is compensated) so card icons look consistent at thumbnail size
  (ADR [0006](docs/adr/0006-normalized-stroke-width-project-thumbnails.md)).
6. Applies a placeholder gradient (shared palette lib, seeded by repo, shades 400–900) to
  projects whose favicon had none.
7. Defaults to sorting by `pushed_at` (most recent first).

The shared palette lib and the Material Colors data are loaded "like a CDN asset" from
`raw.githubusercontent.com` (the `favicon-creator` repo, `main` branch) — see
`scripts/lib/palette-loader.mjs`.

Run with `--no-favicons` to skip the favicon download step and instead reuse whatever SVG
favicons already exist in `tmp/` (useful for a quick local experiment without re-hitting GitHub):

```
node scripts/generate.mjs --no-favicons
```

The GitHub token is read from `.env` (`GITHUB_TOKEN=...`) but is optional — the script also
works against the public API without it. `.env` is gitignored.

#### config.json

```jsonc
{
  "owner": "danielmroczek",            // GitHub account to pull projects from
  "ignoredProjects": [],               // exact repo names to exclude
  "include": {},                       // (reserved) opt back into default exclusions
  "sort": "pushed",                    // "pushed" | "created" | "full_name" | "size"
  "strokeNormalization": {             // flat stroke-width baked during extraction (ADR 0006)
    "enabled": true,
    "target": 1.5
  },
  "overrides": {
    "drum-pad": {                      // key = repo name
      "title": "Drumpad",              // optional curated display title
      "description": "...",            // optional curated description
      "tags": ["music", "audio"],      // optional curated tags (merged with GitHub topics)
      "href": "https://...",           // optional explicit demo URL
      "favicon": "https://.../x.svg",  // optional explicit favicon URL
      "iconSvg": "<path .../>",        // optional override icon (wins over extracted one)
      "gradientCSS": "linear-gradient(...)", // optional override gradient
      "strokeNormalize": false         // optional: keep this favicon's original stroke-widths
    }
  }
}
```

`overrides` is the only place for hand curation (nice titles, descriptions, tags GitHub can't
infer, custom demo/favicon locations). Everything else is pulled live.

### Favicon script

`scripts/favicons.mjs` is the thin CLI around the shared favicon logic used by the generator.
It reads `projects.json`, downloads SVG favicons, and extracts gradient + icon data back into
`projects.json`. It supports two flags:

- `--download-only` — download favicons to `tmp/` without extracting data
- `--extract-only` — extract data from existing SVGs in `tmp/` without downloading

Both extraction paths read the `strokeNormalization` block and per-repo
`strokeNormalize: false` overrides from `config.json`.

Without flags, it does both (download then extract). Prefer `scripts/generate.mjs` for normal
use — it regenerates the whole file including favicons.

## Favicon format & checker

Card thumbnails (gradient + white icon) are extracted from each project's SVG favicon. To keep
extraction simple and predictable, favicons should follow the **canonical favicon format**
described in [`docs/favicon-format.md`](docs/favicon-format.md). If a favicon renders wrong,
the fix belongs in the favicon (in its own repo) — not in the script.

Before changing a favicon, check it against the format:

```
node scripts/check-favicon.mjs path/to/favicon.svg
```

It lists hard violations to fix (including `style="..."` attributes — CSS declarations must be
written as presentation attributes like `fill`, `stroke`, `stroke-width` directly on the shapes)
and softer recommendations (e.g. a missing `id="icon"` marker — see the format spec). `tests/check.mjs` also warns about
favicons that break rendering, so you'll be reminded when a project's favicon drifts from the
format.

## Automated build & deploy

`.github/workflows/build-and-deploy.yml` builds and publishes the site to GitHub Pages:

- **Daily** at 04:17 UTC (`schedule`) — refreshes the project data.
- **On every push** to `main` (`push`).
- **On demand** via *Actions → Build and deploy site → Run workflow*, or
  `gh workflow run build-and-deploy.yml`.

Each run executes `scripts/generate.mjs` with the built-in `GITHUB_TOKEN`, validates the
result with `tests/check.mjs`, copies the site (including the freshly generated
`projects.json`) into an artifact and deploys it. Nothing is committed: `projects.json` is
git-ignored and exists only in the deployed artifact (and locally after a manual run).

The repository's Pages source must be **GitHub Actions** (*Settings → Pages → Source*), not a
branch. Pushes to the individual project repositories cannot trigger a workflow here — the
daily run (or a manual dispatch) is what picks them up.

## Setup

To run this website locally (development):

1. Clone the repository
2. Generate the data: `node scripts/generate.mjs` (writes the git-ignored `projects.json`)
3. Serve the directory over HTTP (required, since `fetch("projects.json")` is blocked on `file://`
   pages), for example: `python -m http.server`
4. Open `http://localhost:8000` in your browser

> Note: GitHub Pages serves the site over HTTPS, so no server is needed in production.

## Checks

A zero-dependency sanity check validates the structure of the generated `projects.json` and the
tag-filter logic. Generate the file first, then run it with Node:

```
node tests/check.mjs
```

## Contact

- GitHub: [@danielmroczek](https://github.com/danielmroczek)

## License

This project is licensed under the MIT License - see the LICENSE file for details.
