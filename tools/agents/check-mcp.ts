/**
 * Starts every server of `.mcp.json` like an agent would, and asks for its tools.
 *
 * Usage: pnpm agents:check
 */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

import { z } from 'zod';

const serverSchema = z.object({
  command: z.string(),
  args: z.array(z.string()),
  env: z.record(z.string(), z.string()).default({}),
});
const replySchema = z.object({
  id: z.number().optional(),
  result: z.object({ tools: z.array(z.object({ name: z.string() })).default([]) }).optional(),
});

const patience = 45_000;

const hello = {
  protocolVersion: '2025-06-18',
  capabilities: {},
  clientInfo: { name: 'check', version: '1' },
};

function toolsOf({ command, args, env }: z.infer<typeof serverSchema>): Promise<string[]> {
  const child = spawn(command, args, { env: { ...process.env, ...env } });
  let complaints = '';
  child.stderr.on('data', (text: Buffer) => {
    complaints += text.toString();
  });
  const send = (message: object) => {
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`);
  };

  return new Promise<string[]>((resolve, reject) => {
    const fail = () => {
      reject(new Error(complaints.trim().split('\n').slice(-3).join('\n') || 'No answer'));
    };
    const alarm = setTimeout(fail, patience);
    child.once('error', reject);
    child.once('exit', fail);
    child.once('close', () => {
      clearTimeout(alarm);
    });
    createInterface({ input: child.stdout }).on('line', (line) => {
      const { id, result } = replySchema.parse(JSON.parse(line));
      if (id === 1) {
        send({ method: 'notifications/initialized' });
        send({ id: 2, method: 'tools/list' });
      }
      if (id === 2) resolve(result?.tools.map(({ name }) => name) ?? []);
    });
    send({ id: 1, method: 'initialize', params: hello });
  }).finally(() => {
    child.kill();
  });
}

const { mcpServers } = z
  .object({ mcpServers: z.record(z.string(), serverSchema) })
  .parse(JSON.parse(readFileSync('.mcp.json', 'utf8')));

const results = await Promise.all(
  Object.entries(mcpServers).map(async ([name, server]) => {
    try {
      const tools = await toolsOf(server);
      console.log(`✓ ${name}: ${tools.length} tools (${tools.slice(0, 4).join(', ')}…)`);
      return tools.length > 0;
    } catch (error) {
      console.log(`✗ ${name}: ${error instanceof Error ? error.message : 'unknown reason'}`);
      return false;
    }
  }),
);
process.exitCode = results.every(Boolean) ? 0 : 1;
