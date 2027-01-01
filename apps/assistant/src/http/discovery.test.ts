import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { discoveryDocuments } from './discovery.ts';
import { identity, origin } from './identity.ts';

const bodyOf = (path: string) => discoveryDocuments.find((one) => one.path === path)?.body ?? '';
const read = <Shape>(path: string, shape: z.ZodType<Shape>) =>
  shape.parse(JSON.parse(bodyOf(path)));

describe('how other agents find this one (AGT-06)', () => {
  it('has a catalogue that only leads to documents that exist, each with its type', () => {
    const { entries } = read(
      '/.well-known/ard.json',
      z.object({
        specVersion: z.literal('1.0'),
        entries: z.array(
          z.object({
            identifier: z.string().regex(/^urn:air:bpaz\.dev:[\w-]+$/),
            type: z.string(),
            url: z.url(),
            representativeQueries: z.array(z.string()).min(2).max(5),
          }),
        ),
      }),
    );
    expect(entries).toHaveLength(3);
    expect(entries.filter(({ url }) => bodyOf(url.replace(origin, '')) === '')).toEqual([]);
  });

  it('has a server card with the limits of its schema', () => {
    const card = read(
      '/api/mcp/server-card',
      z.object({
        name: z.string().regex(/^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/),
        description: z.string().min(1).max(100),
        title: z.string().max(100),
        version: z.string(),
        remotes: z.array(z.object({ type: z.literal('streamable-http'), url: z.url() })),
      }),
    );
    expect(card).toMatchObject({ name: identity.name, version: identity.version });
  });

  it('says how to tell that something is not safe, and for how long that is true', () => {
    const text = bodyOf('/.well-known/security.txt');
    expect(text).toMatch(/^Contact: https:\/\/github\.com\/.+\/security\/advisories\/new$/m);
    // The standard asks for less than a year or so, and nobody has to remember: it begins again with each version
    const days = (Date.parse(/^Expires: (.+)$/m.exec(text)?.[1] ?? '') - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(364);
    expect(days).toBeLessThanOrEqual(365);
  });

  it('says how to talk to Jen in both versions of A2A', () => {
    expect(JSON.parse(bodyOf('/.well-known/agent-card.json'))).toMatchObject({
      name: 'Jen',
      supportedInterfaces: [{ protocolVersion: '1.0' }, { protocolVersion: '0.3' }],
      protocolVersion: '0.3.0',
      url: `${origin}/api/a2a`,
    });
  });

  it('publishes a skill whose digest is the one of its text', () => {
    const { skills } = read(
      '/.well-known/agent-skills/index.json',
      z.object({
        skills: z.tuple([z.object({ name: z.string(), url: z.string(), digest: z.string() })]),
      }),
    );
    const text = bodyOf(skills[0].url);
    expect(text).toMatch(new RegExp(`^---\nname: ${skills[0].name}\n`));
    expect(skills[0].digest).toBe(`sha256:${createHash('sha256').update(text).digest('hex')}`);
  });
});
