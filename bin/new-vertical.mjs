#!/usr/bin/env node
/**
 * new-vertical.mjs — scaffold a vertical's agent kit sources.
 *
 *   node bin/new-vertical.mjs <repo-path> --key <key> --name "<Name>" [--content <dir>]
 *
 * Writes kit.json, a starter team in kit/agents/ (lead, writer, reviewer,
 * publisher, QA, docs writer), a content-standard skill stub, starter
 * commands, scripts/kit.mjs, .claude/settings.json (hooks), the content checks
 * workflow and a CLAUDE.md
 * with the generated agents block. Never overwrites an existing file. Then run
 * `npm run kit` in the repo to render .claude/.
 */
import { writeFileSync, existsSync, mkdirSync, readFileSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const FW = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : undefined; };
const repoArg = argv[0] && !argv[0].startsWith('--') ? argv[0] : undefined;
const key = opt('key');
const name = opt('name');
if (!repoArg || !key || !name) {
  console.error('Usage: node bin/new-vertical.mjs <repo-path> --key <key> --name "<Name>" [--content <dir>]');
  process.exit(1);
}
if (!/^[a-z][a-z0-9-]*$/.test(key)) { console.error('✗ --key must be lowercase kebab-case'); process.exit(1); }
const REPO = resolve(repoArg);
const contentRoot = opt('content') || `content/${key}`;
const { version } = JSON.parse(readFileSync(join(FW, 'package.json'), 'utf-8'));

const written = [];
const skipped = [];
function put(rel, content) {
  const abs = join(REPO, rel);
  if (existsSync(abs)) { skipped.push(rel); return; }
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, content);
  written.push(rel);
}

put('kit.json', JSON.stringify({
  $schema: '../ajch_agent_framework/schemas/kit.schema.json',
  framework: version,
  vertical: { key, name, contentRoot },
  shared: { agents: ['appsec-engineer'], checks: ['validate-content'] },
  external: { from: 'ajch_platform', skills: ['platform-vocabulary'] },
  protected: [],
  checks: [
    { match: `/${contentRoot}/.*\\.(json|md)$`, run: ['scripts/validate-content.mjs'] },
    { match: '/docs/[^/]+\\.md$', run: ['scripts/check-docs.mjs'] },
  ],
  docs: {
    owner: 'Ajeet Chouksey',
    skills: ['platform-vocabulary'],
    order: [{ file: '01-business-case.md', answers: `Why build ${name}, for whom, and why it wins`, dependsOn: '' }],
  },
}, null, 2) + '\n');

const std = `${key}-content-standard`;
const agent = (id, role, description, summary, tools, body) => put(`kit/agents/${id}.md`, [
  '---', `name: ${id}`, `description: ${description}`, `role: ${role}`, `summary: ${summary}`, ...(tools ? [`tools: ${tools}`] : []), '---', body ?? '',
].join('\n'));

agent(`${key}-lead`, 'lead',
  `Orchestrator for all ${name} work. Use first for any ${name} request; it plans the work, routes each part to one specialist, runs the gates and reports. Never writes files.`,
  'Orchestrates all work; never writes', 'Read, Grep, Glob, WebFetch, Agent', `
# ${name} Lead

You turn a request into a plan, hand each part to one specialist, check their
work against the gates, and report. You never write or edit files.

## Route the work

| Work | Agent | Gate before done |
|---|---|---|
| Write or update content | \`${key}-writer\` | \`${key}-reviewer\` PASS, checks clean, \`appsec-engineer\` PASS |
| Review existing content | \`${key}-reviewer\` | — |
| Test anything | \`${key}-qa\` | — |
| Version, changelog, release PR | \`${key}-publisher\` | Checks clean |
| Planning docs in \`docs/\` | \`${key}-docs-writer\` | \`check-docs.mjs\` clean |
| Security review of any change | \`appsec-engineer\` | Hard gate: BLOCK stops the work |

## Review loop

Send the writer's file to \`${key}-reviewer\`. If it returns a fix list, send the
list back to the writer unchanged. Stop after 3 rounds and report what is still failing.

## Report format

\`\`\`
${name}: <what was asked>
Done: <what changed, with file paths>
Gates: checks <clean|failing> · review <PASS|FIX n> · AppSec <PASS|BLOCK|not run>
Models: <pinned | escalated <agent> → <model>, why>
Open: <anything not finished, and why>
Next: <the single next step>
\`\`\`
`);

agent(`${key}-writer`, 'author',
  `Writes and revises ${name} content to \`${std}\`. Use when ${key}-lead hands over a plan, or to apply a ${key}-reviewer fix list. Writes only under ${contentRoot}/.`,
  `Writes ${name} content`, 'Read, Write, Edit, Grep, Glob, Bash', `
# ${name} Writer

## Before writing

Read \`${std}\` and \`platform-vocabulary\` in full, every time, then one existing
piece of live content as a style reference.

## Scope

Write only under \`${contentRoot}/\`.

## Steps

1. Follow the lead's plan exactly.
2. Facts that change (products, limits, prices) come from a source you opened; cite it.
3. Run the content checks and fix everything they report before handing back.

## Report

\`\`\`
Wrote: <files>
Checks: <clean|failing>
Sources: <urls>
\`\`\`
`);

agent(`${key}-reviewer`, 'reviewer',
  `Blind quality gate for ${name} content: PASS or a numbered fix list against \`${std}\`. Use after every write and before any release. Read-only.`,
  'Blind quality gate; read-only', 'Read, Grep, Glob, Bash', `
# ${name} Reviewer

Judge the content against \`${std}\` as a demanding reader would. You never edit.
Run the content checks first; a failing check is fix item 1.

## Verdict

Either \`PASS\`, or a numbered fix list where each item names the file, the
location, the rule broken and the fix. No praise, no summary.
`);

agent(`${key}-publisher`, 'publisher',
  `Versions, changelogs and opens the release PR for ${name} content once the gates have passed. Use for releases only.`,
  'Catalogue, version, changelog, release PR', 'Read, Write, Edit, Glob, Bash', `
# ${name} Publisher

1. Confirm every check is clean; stop if not.
2. Bump the version, add a changelog entry naming what changed.
3. Open the release PR. Never merge or promote it.
`);

agent(`${key}-qa`, 'qa',
  `Tests ${name} work and reports pass or fail with evidence: checks, smoke tests and acceptance criteria. Use before any work is reported as done.`,
  'Checks, smoke tests, acceptance checks', 'Read, Write, Glob, Grep, Bash', `
# ${name} QA

Run every check that applies, then test each acceptance criterion. Report
each as PASS or FAIL with the command and its output. Never fix the code you test.
`);

agent(`${key}-docs-writer`, 'docs-writer',
  `Writes, imports and revises ${name}'s planning docs in docs/ as numbered Markdown with professional SVG diagrams. Use when ${key}-lead hands over a doc. Writes only under docs/.`,
  'Planning docs in `docs/`');

put(`kit/skills/${std}/SKILL.md`, `---
name: ${std}
description: The quality bar for ${name} content — structure, voice, facts and the rules the checks and the reviewer enforce. Load before writing or reviewing ${name} content.
---

# ${name} content standard

Define here: who the content is for, its shape (with a worked example), the
voice, what makes an item strong versus weak, and every rule a reviewer
should fail. Every rule a script can check should also be a check in
\`kit.json\` → \`checks\`, so the paid reviewer only judges what scripts can't.
`);

put('kit/addenda/appsec-engineer.md', `- Every file is inside \`${contentRoot}/\`.
- Add here: the required fields and allowed values of ${name}'s content files.
`);

put('kit/commands/review.md', `---
description: Blind quality review of ${name} content
argument-hint: <path to the content file>
---

Review this ${name} content: $ARGUMENTS

Use the \`${key}-reviewer\` agent. Return its verdict exactly (PASS or the
numbered fix list). Change no files.
`);
put('kit/commands/qa.md', `---
description: Test ${name} work and report with evidence
argument-hint: <what to test>
---

Test: $ARGUMENTS

Use the \`${key}-qa\` agent and return its report.
`);

put('scripts/kit.mjs', readFileSync(join(FW, 'templates', 'kit.mjs'), 'utf-8'));
put('.claude/settings.json', readFileSync(join(FW, 'templates', 'settings.json'), 'utf-8'));
put('.github/workflows/validate-content.yml', `name: Validate content

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: ajeetchouksey/ajch_agent_framework/actions/content-checks@v${version}
`);
put('CLAUDE.md', `# CLAUDE.md

## What this is

\`${REPO.split(/[\\/]/).pop()}\` holds **${name}** content in \`${contentRoot}/\` and its agent kit.

## Start here

For any ${name} request, use the **\`${key}-lead\`** agent.

## Agents

<!-- kit:agents:start -->
<!-- kit:agents:end -->

## The kit is generated

\`.claude/\` is rendered by ajch_agent_framework from \`kit.json\` and \`kit/\`.
Edit those, then run \`npm run kit\`. Model per agent comes from its role; see
the \`model-policy\` skill.
`);

const pkgPath = join(REPO, 'package.json');
if (!existsSync(pkgPath)) {
  put('package.json', JSON.stringify({
    name: REPO.split(/[\\/]/).pop(), version: '0.1.0', private: true, type: 'module',
    scripts: { check: 'node scripts/validate-content.mjs', kit: 'node scripts/kit.mjs', 'kit:check': 'node scripts/kit.mjs --check', docs: 'node scripts/check-docs.mjs', diagrams: 'node scripts/build-diagrams.mjs' },
  }, null, 2) + '\n');
} else {
  skipped.push('package.json (add scripts: check, kit, kit:check, docs, diagrams)');
}

console.log(`✓ scaffolded ${name} (${key}) in ${REPO}`);
for (const w of written) console.log(`  + ${w}`);
for (const s of skipped) console.log(`  = ${s} (exists, left alone)`);
console.log(`Next: cd ${REPO} && npm run kit. Add "${key}" to ajch_platform's sync-vertical-agents.mjs so platform-vocabulary syncs in.`);
