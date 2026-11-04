import { diagram, node, decision, edge, group, note } from '../../../tools/diagram-kit.mjs';

export default diagram({
  title: 'How the framework works',
  subtitle: 'Shared roles and tiers plus a vertical\'s own sources render into .claude/, and CI blocks drift',
  description: 'The framework (roles, tiers, templates) and a vertical (kit.json and kit/) feed the renderer, which writes .claude/ and a lock file. A guard hook blocks hand edits to generated files; CI checks the lock and sends any drift back to the sources, otherwise the change merges.',
  width: 1104,
  height: 368,
  legend: [
    { kind: 'plain', label: 'Source' },
    { kind: 'step', label: 'Framework step' },
    { kind: 'live', label: 'Generated output' },
    { kind: 'risk', label: 'Check' },
    { kind: 'good', label: 'Outcome' },
  ],
  items: [
    group({ x: 0, y: 0, w: 248, h: 336, title: 'Inputs' }),
    node({ id: 'fw', x: 24, y: 56, w: 200, kind: 'plain', eyebrow: 'ajch_agent_framework', title: 'Roles, tiers, templates', sub: 'Model IDs live only here' }),
    node({ id: 'kit', x: 24, y: 200, w: 200, kind: 'plain', eyebrow: 'Vertical repo', title: 'kit.json + kit/', sub: 'Agents declare a role, never a model' }),
    node({ id: 'render', x: 312, y: 120, w: 176, eyebrow: 'npm run kit', title: 'Render', sub: 'bin/render.mjs' }),
    node({ id: 'claude', x: 560, y: 40, w: 208, kind: 'live', eyebrow: 'Generated', title: '.claude/', sub: 'Agents, skills, commands, hooks' }),
    node({ id: 'lock', x: 560, y: 200, w: 208, kind: 'live', eyebrow: 'Generated', title: 'kit.lock.json', sub: 'Version and a hash per file' }),
    decision({ id: 'drift', x: 872, y: 196, w: 128, h: 104, title: 'Drift?' }),
    node({ id: 'merge', x: 1032, y: 212, w: 72, h: 72, kind: 'good', title: 'Merge', align: 'center' }),
    note({ x: 572, y: 172, w: 200, text: 'Guard hook blocks hand edits here', kind: 'risk' }),
    edge({ from: 'fw', to: 'render', label: 'roles + tiers' }),
    edge({ from: 'kit', to: 'render', label: 'sources' }),
    edge({ from: 'render', to: 'claude', label: 'writes' }),
    edge({ from: 'render', to: 'lock', label: 'writes' }),
    edge({ from: 'lock', to: 'drift', label: 'kit:check in CI' }),
    edge({ from: 'drift', to: 'merge', label: 'no', kind: 'good' }),
    edge({ from: 'drift', to: 'kit', label: 'yes: fix sources, re-render', kind: 'stop', dashed: true, fromSide: 'bottom', toSide: 'bottom', via: [[936, 352], [124, 352]] }),
  ],
});
