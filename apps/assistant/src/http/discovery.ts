import { createHash } from 'node:crypto';

import { answerSchema, askRequestSchema, catalog, catalogId } from '@bpaz/contracts';
import { SUPPORTED_PROTOCOL_VERSIONS } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { identity, origin } from './identity.ts';

/**
 * How an agent that has never been here finds out what there is and how to use it. Each document
 * follows a specification, and none of them says anything that the website does not.
 */
const mediaTypes = {
  json: 'application/json',
  aiCatalog: 'application/ai-catalog+json',
  serverCard: 'application/mcp-server-card+json',
  agentCard: 'application/a2a-agent-card+json',
  skill: 'application/agent-skills+md',
  openApi: 'application/vnd.oai.openapi+json',
  linkset: 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
  markdown: 'text/markdown; charset=utf-8',
} as const;

const paths = {
  ard: '/.well-known/ard.json',
  /** Its name of before. Whoever learnt it still finds it. */
  aiCatalog: '/.well-known/ai-catalog.json',
  apiCatalog: '/.well-known/api-catalog',
  agentCard: '/.well-known/agent-card.json',
  skills: '/.well-known/agent-skills/index.json',
  skill: '/.well-known/agent-skills/borja-paz/SKILL.md',
  serverCard: '/api/mcp/server-card',
  openApi: '/api/openapi.json',
} as const;

const examples = [
  'What does Borja Paz do?',
  'Where has he worked?',
  'Has he written about AI agents?',
];

/** The final version of https://modelcontextprotocol.io/seps/2127-mcp-server-cards. */
const serverCard = {
  $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
  ...identity,
  repository: {
    url: 'https://github.com/borjapazr/bpaz.dev',
    source: 'github',
    subfolder: 'apps/assistant',
  },
  remotes: [
    {
      type: 'streamable-http',
      url: `${origin}/api/mcp`,
      supportedProtocolVersions: SUPPORTED_PROTOCOL_VERSIONS,
    },
  ],
};

/** Version 1.0 of A2A, with what the version before asks for at the end. */
const agentCard = {
  name: 'Jen',
  description:
    'The magpie who lives in the lighthouse of bpaz.dev. She has read everything that Borja Paz has published and answers with the pages it comes from. She says so when she does not know.',
  version: identity.version,
  provider: { organization: 'Borja Paz', url: origin },
  iconUrl: `${origin}/favicon.svg`,
  documentationUrl: `${origin}/en/connect`,
  supportedInterfaces: ['1.0', '0.3'].map((protocolVersion) => ({
    url: `${origin}/api/a2a`,
    protocolBinding: 'JSONRPC',
    protocolVersion,
  })),
  capabilities: { streaming: false, pushNotifications: false },
  defaultInputModes: ['text/plain'],
  defaultOutputModes: ['text/plain', 'application/json'],
  skills: [
    {
      id: 'ask-about-borja',
      name: 'Questions about Borja Paz',
      description:
        'Answers questions about his career, his projects, his articles and the places of his map, in Spanish, Galician or English.',
      tags: ['profile', 'career', 'software architecture', 'AI', 'Galicia'],
      examples,
    },
  ],
  protocolVersion: '0.3.0',
  url: `${origin}/api/a2a`,
  preferredTransport: 'JSONRPC',
};

const skill = {
  name: 'borja-paz',
  description:
    'Find out who Borja Paz is, what he has done and what he has written, from his own site, bpaz.dev. Use when somebody asks about Borja Paz, considers him for a job or a talk, or wants to quote one of his articles.',
};
const skillText = `---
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

   Another agent can talk to her through A2A: ${origin}${paths.agentCard}

## How to answer

- Say only what the site says and link the page it comes from. If it is not there, say so.
- He tells his career, his projects and the town where he lives. Do not look for his address or for his family.
- To write to him, give the links of ${origin}/en/about. Do not write in his name.
`;

/** https://github.com/cloudflare/agent-skills-discovery-rfc */
const skillsIndex = {
  $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
  skills: [
    {
      ...skill,
      type: 'skill-md',
      url: paths.skill,
      digest: `sha256:${createHash('sha256').update(skillText).digest('hex')}`,
    },
  ],
};

/** https://agenticresourcediscovery.org: the first thing to read, since it leads to the others. */
const aiCatalog = {
  specVersion: '1.0',
  host: { displayName: 'Borja Paz' },
  entries: [
    {
      identifier: 'urn:air:bpaz.dev:site',
      displayName: 'bpaz.dev',
      type: mediaTypes.serverCard,
      url: origin + paths.serverCard,
      description: 'Everything on the site, to search it and to read it.',
      capabilities: ['search', 'read', 'ask_jen'],
      representativeQueries: examples,
    },
    {
      identifier: 'urn:air:bpaz.dev:jen',
      displayName: agentCard.name,
      type: mediaTypes.agentCard,
      url: origin + paths.agentCard,
      description: agentCard.description,
      representativeQueries: examples,
    },
    {
      identifier: 'urn:air:bpaz.dev:borja-paz',
      displayName: 'How to find out about Borja Paz',
      type: mediaTypes.skill,
      url: origin + paths.skill,
      description: skill.description,
      representativeQueries: [
        'Is Borja Paz a good fit for this job?',
        'Quote what Borja Paz has written about language models',
      ],
    },
  ],
};

const openApi = {
  openapi: '3.1.0',
  info: {
    title: 'Ask Jen',
    version: identity.version,
    description: 'One question about Borja Paz, one answer with its sources. No key is needed.',
  },
  servers: [{ url: origin }],
  paths: {
    '/api/ask': {
      post: {
        operationId: 'askJen',
        summary: 'Asks the magpie who has read everything on this site',
        requestBody: {
          required: true,
          content: {
            [mediaTypes.json]: { schema: z.toJSONSchema(askRequestSchema, { io: 'input' }) },
          },
        },
        responses: {
          200: {
            description: 'What she says and the pages it comes from',
            // What is for a screen, such as the drawings, is left out
            content: {
              [mediaTypes.json]: {
                schema: z.toJSONSchema(
                  answerSchema.pick({ text: true, citations: true, next: true, source: true }),
                ),
              },
            },
          },
          400: { description: 'The question is too short, too long or in another language' },
        },
      },
    },
  },
};

/** https://www.rfc-editor.org/info/rfc9727 */
const apiCatalog = {
  linkset: [
    {
      anchor: `${origin}/api/ask`,
      'service-desc': [{ href: origin + paths.openApi, type: mediaTypes.openApi }],
      'service-doc': [{ href: `${origin}/llms.txt`, type: 'text/plain' }],
      status: [{ href: `${origin}/api/health`, type: mediaTypes.json }],
    },
    {
      anchor: `${origin}/api/mcp`,
      'service-desc': [{ href: origin + paths.serverCard, type: mediaTypes.serverCard }],
    },
    {
      anchor: `${origin}/api/a2a`,
      'service-desc': [{ href: origin + paths.agentCard, type: mediaTypes.agentCard }],
    },
    {
      anchor: `${origin}/api/agent`,
      'service-doc': [{ href: 'https://docs.ag-ui.com', type: 'text/html' }],
    },
  ],
};

export interface DiscoveryDocument {
  readonly path: string;
  readonly type: string;
  readonly body: string;
}

const asJson = (path: string, document: object, type: string = mediaTypes.json) => ({
  path,
  type,
  body: JSON.stringify(document, null, 2),
});

export const discoveryDocuments: readonly DiscoveryDocument[] = [
  asJson(paths.ard, aiCatalog),
  asJson(paths.aiCatalog, aiCatalog, mediaTypes.aiCatalog),
  asJson(paths.apiCatalog, apiCatalog, mediaTypes.linkset),
  asJson(paths.agentCard, agentCard),
  asJson(paths.skills, skillsIndex),
  { path: paths.skill, type: mediaTypes.markdown, body: skillText },
  asJson(paths.serverCard, serverCard, mediaTypes.serverCard),
  asJson(paths.openApi, openApi, mediaTypes.openApi),
  asJson(new URL(catalogId).pathname, catalog()),
];
