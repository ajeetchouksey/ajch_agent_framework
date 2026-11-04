#!/usr/bin/env node
/**
 * End-to-end tests: scaffold a vertical in a temp folder, render it, and check
 * drift detection, stale cleanup, refusals and the hooks. If a sibling
 * ajch_role_prep checkout exists, also confirm it has no drift (read-only).
 */
import { spawnSync } from 'child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, appendFileSync } from 'fs';
import { join, dirname } from 'path';
import { tmpdir } from 'os';
import { fileURLToPath } from 'url';

const FW = join(dirname(fileURLToPath(import.meta.url)), '..');
const node = (args, opts = {}) => spawnSync(process.execPath, args, { encoding: 'utf-8', ...opts });
const render = (repo, ...a) => node([join(FW, 'bin', 'render.mjs'), repo, ...a]);
let failed = 0;
function t(name, ok, detail = '') {
  console.log(`${ok ? '✓' : '✗'} ${name}${ok ? '' : `\n    ${detail.trim().split('\n').join('\n    ')}`}`);
  if (!ok) failed++;
}

const repo = mkdtempSync(join(tmpdir(), 'kit-test-'));
try {
  const s = node([join(FW, 'bin', 'new-vertical.mjs'), repo, '--key', 'demo', '--name', 'Demo']);
  t('scaffolds a vertical', s.status === 0 && existsSync(join(repo, 'kit.json')), s.stderr);

  let r = render(repo);
  t('renders the scaffold', r.status === 0, r.stderr);
  const lead = readFileSync(join(repo, '.claude/agents/demo-lead.md'), 'utf-8');
  t('lead runs on the plan tier', /^model: claude-opus-5-5$/m.test(lead) && /^effort: high$/m.test(lead), lead.slice(0, 400));
  t('lead may spawn exactly the team', /Agent\(demo-docs-writer, demo-publisher, demo-qa, demo-reviewer, demo-writer, appsec-engineer\)/.test(lead), lead.slice(0, 600));
  t('lead gets the framework cost rules', lead.includes('## Models and cost'));
  const qa = readFileSync(join(repo, '.claude/agents/demo-qa.md'), 'utf-8');
  t('qa runs on haiku without effort', /^model: claude-haiku-5-5$/m.test(qa) && !/^effort:/m.test(qa), qa.slice(0, 400));
  const docsWriter = readFileSync(join(repo, '.claude/agents/demo-docs-writer.md'), 'utf-8');
  t('docs writer gets the framework body', docsWriter.includes('# Demo Docs Writer'));
  const cmd = readFileSync(join(repo, '.claude/commands/review.md'), 'utf-8');
  t('commands run on the dispatch tier', /^model: haiku$/m.test(cmd), cmd);
  t('framework skills and checks render', ['model-policy', 'docs-standard', 'svg-diagram-craft'].every((x) => existsSync(join(repo, `.claude/skills/${x}/SKILL.md`))) &&
    ['check-docs.mjs', 'diagram-kit.mjs', 'build-diagrams.mjs'].every((x) => existsSync(join(repo, 'scripts', x))));
  t('CLAUDE.md agents block is filled', readFileSync(join(repo, 'CLAUDE.md'), 'utf-8').includes('| `demo-writer` |'));

  r = render(repo, '--check');
  t('fresh render has no drift', r.status === 0, r.stderr);
  const cfg = JSON.parse(readFileSync(join(repo, '.claude/hooks/kit-config.json'), 'utf-8'));
  const keys = Object.keys(cfg.generated).filter((k) => !['.claude/hooks/kit-config.json', '.claude/kit.lock.json'].includes(k));
  t('generated map is in sorted order (same on every OS)', keys.join('|') === [...keys].sort().join('|'));

  appendFileSync(join(repo, '.claude/agents/demo-writer.md'), '\nhand edit\n');
  r = render(repo, '--check');
  t('check catches a hand edit', r.status === 1 && r.stderr.includes('changed: .claude/agents/demo-writer.md'), r.stderr + r.stdout);
  render(repo);
  t('re-render restores it', render(repo, '--check').status === 0);

  rmSync(join(repo, 'kit/agents/demo-qa.md'));
  r = render(repo);
  t('removing a source removes its generated agent', r.status === 0 && !existsSync(join(repo, '.claude/agents/demo-qa.md')), r.stderr);
  t('settings.json is never touched', existsSync(join(repo, '.claude/settings.json')));

  const writer = join(repo, 'kit/agents/demo-writer.md');
  const orig = readFileSync(writer, 'utf-8');
  writeFileSync(writer, orig.replace('role: author', 'role: author\nmodel: opus'));
  r = render(repo);
  t('refuses a hard-coded model', r.status === 1 && r.stderr.includes('remove "model:"'), r.stderr);
  writeFileSync(writer, orig.replace('role: author', 'role: wizard'));
  r = render(repo);
  t('refuses an unknown role', r.status === 1 && r.stderr.includes('role "wizard"'), r.stderr);
  writeFileSync(writer, orig.replace('role: author', 'role: author\ntier: build'));
  render(repo);
  const reTiered = readFileSync(join(repo, '.claude/agents/demo-writer.md'), 'utf-8');
  t('a tier override changes effort', /^effort: medium$/m.test(reTiered), reTiered.slice(0, 400));
  writeFileSync(writer, orig);
  render(repo);

  const kit = JSON.parse(readFileSync(join(repo, 'kit.json'), 'utf-8'));
  writeFileSync(join(repo, 'kit.json'), JSON.stringify({ ...kit, framework: '9.9.9' }));
  r = render(repo);
  t('refuses a framework version mismatch', r.status === 1 && r.stderr.includes('9.9.9'), r.stderr);
  writeFileSync(join(repo, 'kit.json'), JSON.stringify(kit, null, 2));
  render(repo);

  const hook = (file, path) => node([join(repo, '.claude/hooks', file)], { input: JSON.stringify({ tool_input: { file_path: join(repo, path) } }), env: { ...process.env, CLAUDE_PROJECT_DIR: repo } });
  t('guard blocks a generated file', hook('guard-protected.mjs', '.claude/agents/demo-writer.md').status === 2);
  t('guard blocks a synced file', hook('guard-protected.mjs', '.claude/agents/appsec-engineer.md').status === 2);
  t('guard allows kit sources', hook('guard-protected.mjs', 'kit/agents/demo-writer.md').status === 0);
  mkdirSync(join(repo, 'docs'));
  writeFileSync(join(repo, 'docs', 'README.md'), '# Docs\n\n[missing](01-business-case.md)\n');
  t('validate hook feeds docs failures back', hook('validate-on-write.mjs', 'docs/README.md').status === 2);
  t('validate hook ignores other files', hook('validate-on-write.mjs', 'kit/agents/demo-writer.md').status === 0);

  // Diagrams: build an SVG from source, embed it, and check the docs rules.
  const env = { ...process.env, KIT_ROOT: repo };
  mkdirSync(join(repo, 'docs/diagrams/src'), { recursive: true });
  writeFileSync(join(repo, 'docs/diagrams/src/01-loop.mjs'), `import { diagram, node, decision, edge } from '../../../scripts/diagram-kit.mjs';
export default diagram({ title: 'Loop', subtitle: 'Try until ready', width: 640, height: 200,
  legend: [{ kind: 'step', label: 'Action' }, { kind: 'risk', label: 'Check' }],
  items: [node({ id: 'a', x: 0, y: 40, w: 200, title: 'Try it' }), decision({ id: 'b', x: 300, y: 20, title: 'Ready?' }),
    edge({ from: 'a', to: 'b', label: 'submit' }), edge({ from: 'b', to: 'a', label: 'no', dashed: true, fromSide: 'bottom', toSide: 'bottom', via: [[384, 180], [100, 180]] })] });
`);
  r = node([join(repo, 'scripts/build-diagrams.mjs')], { env });
  const svg = existsSync(join(repo, 'docs/diagrams/01-loop.svg')) ? readFileSync(join(repo, 'docs/diagrams/01-loop.svg'), 'utf-8') : '';
  t('builds an SVG diagram from source', r.status === 0 && /<title id="title">Loop<\/title>/.test(svg) && /prefers-color-scheme:dark/.test(svg), r.stderr + r.stdout);
  t('diagram build check passes when fresh', node([join(repo, 'scripts/build-diagrams.mjs'), '--check'], { env }).status === 0);
  writeFileSync(join(repo, 'docs/README.md'), '# Docs\n\n[01](01-business-case.md)\n');
  writeFileSync(join(repo, 'docs/01-business-case.md'), '# Business case\n\n![The try loop: try, check, retry until ready](diagrams/01-loop.svg)\n*Each try is checked until it is ready.*\n');
  r = node([join(repo, 'scripts/check-docs.mjs')], { env });
  t('check-docs accepts an embedded, captioned SVG', r.status === 0, r.stderr + r.stdout);
  writeFileSync(join(repo, 'docs/01-business-case.md'), '# Business case\n\n![](diagrams/01-loop.svg)\n\n```mermaid\nflowchart LR\n  A --> B\n```\n*Caption here for the block.*\n');
  r = node([join(repo, 'scripts/check-docs.mjs')], { env });
  t('check-docs rejects Mermaid and missing alt text', r.status === 1 && r.stderr.includes('Mermaid block') && r.stderr.includes('no alt text'), r.stderr);
  const bad = join(repo, 'docs/diagrams/src/02-bad.mjs');
  writeFileSync(bad, `import { diagram, node } from '../../../scripts/diagram-kit.mjs';\nexport default diagram({ title: 'Bad', width: 100, height: 100, items: [node({ id: 'x', x: 50, y: 0, w: 200, title: 'Too wide' })] });\n`);
  r = node([join(repo, 'scripts/build-diagrams.mjs')], { env });
  t('diagram kit refuses a card outside the content area', r.status === 1 && r.stderr.includes('outside'), r.stderr);
  rmSync(bad);
} finally {
  rmSync(repo, { recursive: true, force: true });
}

const roleprep = join(FW, '..', 'ajch_role_prep');
if (existsSync(join(roleprep, 'kit.json'))) {
  const r = render(roleprep, '--check');
  t('ajch_role_prep has no drift', r.status === 0, r.stderr);
}

console.log(failed ? `\n${failed} test(s) failed` : '\nall tests passed');
process.exit(failed ? 1 : 0);
