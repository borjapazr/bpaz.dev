import { memorySkillFiles, SkillsExtension } from '@modelcontextprotocol/server/ext/skills';

import { skill, skillText } from '../skill.ts';

/**
 * How to talk about Borja, for the assistants that learn from the server that they are connected to:
 * https://modelcontextprotocol.io/extensions/skills/overview. It is the same text that is found from the domain.
 */
export const skills = await SkillsExtension.load(
  memorySkillFiles({ [`${skill.name}/SKILL.md`]: skillText }),
  { strict: true, cacheHint: { ttlMs: 3_600_000, cacheScope: 'public' } },
);
