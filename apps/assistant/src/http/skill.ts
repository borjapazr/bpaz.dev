import { origin } from './identity.ts';

/** What an agent has to know to talk about Borja. It is found from the domain, and through MCP: the same one. */
export const skill = {
  name: 'borja-paz',
  description:
    'Find out who Borja Paz is, what he has done and what he has written, from his own site, bpaz.dev. Use when somebody asks about Borja Paz, considers him for a job or a talk, or wants to quote one of his articles.',
};
export const skillText = `---
name: ${skill.name}
description: ${skill.description}
---

# Borja Paz

Everything here is public, in Spanish, Galician and English, and needs no key.

## Where to look

1. ${origin}/llms.txt lists every page. Add \`.md\` to the address of a page to get it as Markdown.
2. If you speak MCP, connect to ${origin}/api/mcp and start with the tool \`search\`.
3. For a short answer with its sources, ask Jen, who has read it all:

   \`\`\`sh
   curl ${origin}/api/ask -H 'content-type: application/json' \\
     -d '{"question":"What does Borja do?","locale":"en"}'
   \`\`\`

   Another agent can talk to her through A2A: ${origin}/.well-known/agent-card.json

## How to answer

- Say only what the site says and link the page it comes from. If it is not there, say so.
- He tells his career, his projects and the town where he lives. Do not look for his address or for his family.
- To write to him, give the links of ${origin}/en/about. Do not write in his name.
`;
