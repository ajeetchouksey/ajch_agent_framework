// Renders /doc for any kit with a docs-writer agent.
export default ({ vertical, agentFor, header, dispatchModel }) => `---
${header}
description: Write, update or import a ${vertical.name} planning doc into docs/
argument-hint: <doc name or topic, or a claude.ai Docs/artifact link to import>
model: ${dispatchModel}
---

Write or import this ${vertical.name} doc: $ARGUMENTS

Use the \`${agentFor('docs-writer')}\` agent. It follows \`docs-standard\`:
numbered file in reading order, header block, Mermaid diagrams with captions,
README updated. Done when \`node scripts/check-docs.mjs\` is clean. Return the
agent's report.
`;
