# AaryaAI agent framework

Role-based Claude Code agent kits for every AaryaAI vertical: the right model
for each job, shared skills, hooks and checks, defined once and rendered into
each vertical repo.

## Why

Every vertical (Role Prep, SkillUp, blog, use cases, HOL labs) runs the same
kind of team: a lead that plans, writers, a reviewer gate, a publisher, QA, and
AppSec. Before this framework each repo hand-copied that team, hand-picked
models per file and wired its own hooks. Copies drifted, and a model change
meant editing dozens of files.

The framework separates what is shared from what is domain:

| Shared, owned here | Domain, owned by the vertical |
|---|---|
| Roles, tiers and model IDs (`roles.json`, `tiers.json`) | Each agent's description, tools and body (`kit/agents/`) |
| The process from idea to release (`sdlc` skill) | Its rules for a shared agent (`kit/addenda/`) |
| Security and diagram gates (`shared/agents/`) and shared skills | Which shared files it uses (`kit.json` → `shared`) |
| The lead's process, cost and escalation rules | Its skills (`kit/skills/`) and commands (`kit/commands/`) |
| `model-policy` and `docs-standard` skills, `/doc` | Content checks and protected paths (`kit.json`) |
| Guard and validate hooks, `validate-content.mjs`, `check-docs.mjs` | Docs order and owner (`kit.json`) |

## How it works

![How the framework works: framework roles and tiers plus a vertical's kit.json and kit/ render into .claude/ and a lock file, and CI sends any drift back to the sources](docs/diagrams/how-it-works.svg)
*Sources render into .claude/; CI fails on any drift.*

1. **Agents declare a role, never a model.** `role: author` → tier `author` →
   Sonnet 5.5 at high effort. Model IDs live only in `tiers.json`.
2. **Commands run on the dispatch tier** (Haiku): they hand work to a pinned
   agent and relay its report.
3. **The lead's spawn list is generated** from the team, plus shared and synced agents.
4. **Escalation, not higher defaults.** The lead re-runs a step once on the next
   tier after two failures at the same gate, and records it.
5. **Render + lock.** `.claude/kit.lock.json` records the framework version and
   a hash per generated file. The guard hook blocks hand edits to generated
   files; `--check` fails CI on drift. Synced files and `settings.json` are
   never touched.

## Tiers

| Tier | Model | Effort | Roles |
|---|---|---|---|
| `plan` | Opus 5.5 | high | `lead` |
| `judge` | Opus 5.5 | high | `reviewer` |
| `author` | Sonnet 5.5 | high | `author` |
| `build` | Sonnet 5.5 | medium | `engineer`, `designer`, `analyst`, `calibrator`, `docs-writer` |
| `mechanical` | Haiku 5.5 | — | `publisher`, `qa` |
| `dispatch` | Haiku | — | every slash command |

An agent may override `tier:`, `effort:` or `maxTurns:` in its source, with the
evidence in the commit. The tiering evidence (Sonnet matched Opus on authoring
once rules and checker scripts were in place) is in
`ajch_platform/docs/agent-framework.md`.

## From idea to release

Every kit gets the `sdlc` skill: capture, plan, make, check, review, approve,
release and learn. It says who does each step for content and for features, and
what must be true before the step ends. Only a person approves, merges or publishes.

Step 4 runs on GitHub. A content repo's workflow needs one step after checkout:

```yaml
- uses: ajeetchouksey/ajch_agent_framework/actions/content-checks@v0.3.0
```

It fails if generated files were edited by hand or the content is not valid.
Keep its version equal to `kit.json` → `framework`.

## Use it

```bash
# New vertical
node bin/new-vertical.mjs ../ajch_newthing --key newthing --name "New Thing"
cd ../ajch_newthing && npm run kit

# Existing vertical, after editing kit/ or kit.json
npm run kit          # render .claude/
npm run kit:check    # CI: fail on drift
```

A vertical finds this checkout through `KIT_FRAMEWORK` or as the sibling folder
`../ajch_agent_framework`. CI checks out the tag `v<kit.json framework>`.

## Change the framework

- **Model ID or tier:** edit `tiers.json`.
- **Role defaults:** edit `roles.json` (and `roles/*.mjs` for shared bodies or appended sections).
- **Skill, command, hook or check in every kit:** edit `skills/`, `commands/`, `hooks/`, `checks/`.
- **Shared agent or skill a repo opts into:** edit `shared/`. Use `{{vertical.name}}` and
  `{{vertical.contentRoot}}`, never one repo's name; its own rules go in its `kit/addenda/`.

Then: `npm test`, bump `version` in `package.json`, add a `CHANGELOG.md` entry
and open a pull request. Merging tags `v<version>`. After that, in each vertical set `kit.json` → `framework` and run
`npm run kit`.

## Verticals

| Vertical | Repo | Status |
|---|---|---|
| Role Prep | `ajch_role_prep` | On the framework (pilot) |
| Use cases | `ajch_ai_usecases` | Next: pilot of the shared process |
| HOL labs, blog | `ajch_hol_labs`, `ajch_aaryaai_blogs` | After the pilot: agents still synced from ajch_platform |
| SkillUp | `ajch_skillup` | Later |
