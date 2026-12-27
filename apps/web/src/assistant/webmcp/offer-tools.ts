import { z } from 'zod';

import type { BrowserTool } from './browser-tools.ts';
import type { ToolHost } from './tool-host.ts';

const problemSchema = z.object({ error: z.string() });

function schemaOf(schema: z.ZodType, io: 'input' | 'output'): object {
  const { $schema: _, ...rest } = z.toJSONSchema(schema, { io });
  return rest;
}

const outputOf = ({ output }: BrowserTool) => ({
  oneOf: [schemaOf(output, 'output'), schemaOf(problemSchema, 'output')],
});

const execute =
  ({ run }: BrowserTool) =>
  (input: object, { signal }: { readonly signal: AbortSignal }) =>
    run(input, signal);

/** As `document.modelContext` wants it, the one of the trial of Chrome. */
function forTrial(tool: BrowserTool): WebMCP.ModelContextTool {
  const { name, title, description, input, isReadOnly } = tool;
  return {
    name,
    title,
    description,
    inputSchema: schemaOf(input, 'input'),
    outputSchema: outputOf(tool),
    execute: execute(tool),
    ...(isReadOnly ? { annotations: { readOnlyHint: true } } : {}),
  };
}

/** As `window.toolManager` wants it, the one of the draft of December 2026. */
function forDraft(tool: BrowserTool): object {
  const { name, title, description, input, isReadOnly } = tool;
  return {
    name,
    naturalLanguageProperties: {
      title,
      description,
      inputSchema: schemaOf(input, 'input'),
      outputSchema: outputOf(tool),
      annotations: {
        effectHint: isReadOnly ? 'none' : 'modifies',
        outputTrustHint: 'trusted',
        audienceHint: 'user',
      },
    },
    execute: execute(tool),
  };
}

/** Offers the tools until the signal is aborted. */
export async function offerTools(
  { toolManager, modelContext }: ToolHost,
  tools: readonly BrowserTool[],
  signal: AbortSignal,
): Promise<void> {
  await Promise.all(
    tools.map(async (tool) =>
      toolManager
        ? toolManager.registerTool(forDraft(tool), { signal })
        : modelContext?.registerTool(forTrial(tool), { signal }),
    ),
  );
}
