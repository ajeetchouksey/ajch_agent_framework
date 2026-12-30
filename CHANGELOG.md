# Changelog

## 0.3.0 — 2026-12-30

The framework now holds AaryaAI's whole path from idea to release, not only agents.

- New `sdlc` skill in every kit: seven steps from issue to live page, what ends
  each step, and that only a person approves, merges or publishes. Every lead
  is told to follow it.
- Shared agents, skills and checks, chosen in `kit.json` → `shared`:
  `appsec-engineer`, `qa-engineer`, `vertical-pipeline`, `mermaid-diagram-craft`
  and `validate-content`. They replace the copies synced from ajch_platform. A
  repo's own security rules go in `kit/addenda/appsec-engineer.md`.
- `appsec-engineer` stays on Sonnet at high effort, as in ajch_platform, so it
  overrides the reviewer role's tier.
- One content validator, based on ajch_platform's, with the rules of the blog,
  use case, HOL lab and SkillUp copies. With no arguments it checks the whole
  content folder, so the write hook works. New for use cases: the file name
  must match the id, and industry and pattern ids must exist. A related link to
  a missing case is a warning.
- `actions/content-checks`: a GitHub action that runs the drift check and the
  validator, so every content repo has the same pull request checks.
- This repo gets CI, code owners and automatic version tags. The tests also
  upgrade a copy of Role Prep to the new version.
- `new-vertical` scaffolds the shared security agent, validator and workflow.

Upgrading: set `framework` to `0.3.0` and run `npm run kit`. `shared` is optional.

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
