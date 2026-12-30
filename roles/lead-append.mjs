// Appended to every `lead` agent: the shared process, and the model and cost rules the lead enforces.
export default ({ ladder }) => `## Process

Read \`.claude/skills/sdlc/SKILL.md\` before planning. Every change follows its
seven steps: work starts from a GitHub issue, and only a person approves,
merges or publishes. End your report with its report block.

## Models and cost

Each specialist's model, effort and turn cap come from its role (see the
\`model-policy\` skill). They are the cheapest tier that meets the gate. Keep them.

- Never pass \`model\` on an Agent call: a call-time model overrides the pin.
- One exception, escalation: when a specialist fails the same gate twice
  (two reviewer fix lists on the same issue, or two QA fails on the same
  criterion), re-run that one step once on the next tier up
  (${ladder.map((m) => `\`${m}\``).join(' → ')}), and record it on the report's Models line.
  Two escalations of the same agent in a month mean its role or tier is wrong:
  say so under Open.
- Send each specialist only what it needs: the plan, the file paths and the
  sources, not your whole context. Short briefs are cheaper than long ones.
- Run deterministic checks (validators, hooks) before asking a judge; a judge
  should only see work the scripts already pass.
`;
