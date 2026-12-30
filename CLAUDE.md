# CLAUDE.md

Guidance for Claude Code in this repository.

## What this is

`ajch_agent_framework` renders role-based Claude Code agent kits into AaryaAI
vertical repos. Read `README.md` first.

## Layout

| Path | Holds |
|---|---|
| `tiers.json` | Model IDs, the escalation ladder, and tier → model + effort. The only place model IDs live. |
| `roles.json` | Role → tier, turn cap, default tools, shared body or appended section |
| `roles/*.mjs` | Shared agent bodies and sections (functions of the render context) |
| `skills/*.mjs`, `commands/*.mjs` | Framework skills and commands, rendered per vertical |
| `shared/` | Agents and skills a vertical opts into with `kit.json` → `shared` |
| `actions/content-checks/` | The GitHub action content repos run on every pull request |
| `hooks/`, `checks/` | Copied into each vertical; configured by the generated `kit-config.json` |
| `tools/` | Diagram kit and builder, copied into verticals with docs as `scripts/` |
| `docs/diagrams/` | This repo's own diagrams (`node tools/build-diagrams.mjs`) |
| `bin/render.mjs` | Render a vertical, or `--check` it for drift |
| `bin/new-vertical.mjs` | Scaffold a vertical's `kit.json` and `kit/` |
| `templates/` | Files the scaffolder copies (launcher, settings) |
| `schemas/kit.schema.json` | `kit.json` schema |
| `test/run.mjs` | End-to-end tests (`npm test`) |

## Rules

- Never put a model ID anywhere but `tiers.json`.
- Every change runs `npm test`; it also checks `../ajch_role_prep` for drift when present.
- A change that alters rendered output bumps `version` and gets a `CHANGELOG.md`
  entry; verticals opt in by updating `kit.json` → `framework`.
- Rendered files must stay valid Claude Code files: run
  `claude plugin validate --strict` on a vertical's built plugin after changing
  frontmatter.
- Domain content (what a Role Prep writer knows) belongs in the vertical's
  `kit/`, not here. Add to the framework only what at least two verticals share.
