# Changelog

## 0.2.1 — 2026-11-04

- Fix: render output is byte-identical on Windows and Linux. Directory listings
  are sorted everywhere, so `kit-config.json` and `kit.lock.json` no longer
  depend on the filesystem's order (CI on Linux reported drift for a kit
  rendered on Windows).

## 0.2.0 — 2026-11-04

Docs diagrams are rich, professional SVGs instead of Mermaid.

- `tools/diagram-kit.mjs`: AaryaAI brand v2 diagram kit with cards,
  decisions, labelled orthogonal edges with rounded bends, groups, notes,
  quadrant maps and legends. Light and dark mode are built into each SVG,
  with accessible `<title>`/`<desc>`. Refuses unknown kinds, unknown edge
  ends and cards outside the canvas.
- `tools/build-diagrams.mjs`: builds `docs/diagrams/src/*.mjs` to SVG,
  `--check` for CI, `--preview` for light and dark PNGs via Playwright.
- New `svg-diagram-craft` skill. `docs-standard` and the `docs-writer` body
  now require SVG diagrams with alt text and captions, and a visual review.
- `check-docs.mjs` fails on Mermaid blocks, diagrams without alt text or
  caption, and unsafe, unsourced or orphan SVGs.
- Rendered into verticals with docs: `scripts/diagram-kit.mjs` and
  `scripts/build-diagrams.mjs`.

## 0.1.0 — 2026-11-04

First version, extracted from the Role Prep kit.

- Roles (`lead`, `reviewer`, `author`, `engineer`, `designer`, `analyst`,
  `calibrator`, `docs-writer`, `publisher`, `qa`) mapped to tiers (`plan`,
  `judge`, `author`, `build`, `mechanical`, `dispatch`). Model IDs only in `tiers.json`.
- Renderer with lock file and `--check` drift detection; removes stale generated files only.
- Lead's spawn list generated from the team; cost and escalation rules appended to every lead.
- Framework skills `model-policy` and `docs-standard`; `/doc` command; `docs-writer` body.
- Config-driven guard and validate hooks; `check-docs.mjs`.
- `new-vertical` scaffolder, `kit.json` schema, end-to-end tests.
- Pilot: `ajch_role_prep` rendered with no change to agent behaviour beyond
  the generated header and the renamed `docs-standard` skill.
