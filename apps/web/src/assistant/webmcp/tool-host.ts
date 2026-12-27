/** What browsers have of `window.toolManager`, which has no types yet. */
interface ToolManager {
  readonly registerTool: (tool: object, options: { signal: AbortSignal }) => Promise<void>;
  readonly waitForToolsUntil: (offered: Promise<void>) => void;
}

declare global {
  interface Window {
    readonly toolManager?: ToolManager;
  }
}

/**
 * Where a page leaves its tools for the agent of the browser: WebMCP. It is changing its name, so
 * both are looked for. https://webmachinelearning.github.io/webmcp
 */
export interface ToolHost {
  readonly toolManager?: ToolManager;
  readonly modelContext?: WebMCP.ModelContext;
}

/** Null in most browsers, which then do not even download the tools. */
export function findToolHost(): ToolHost | null {
  const { toolManager } = window;
  if (toolManager) return { toolManager };
  const { modelContext } = document;
  return modelContext ? { modelContext } : null;
}
