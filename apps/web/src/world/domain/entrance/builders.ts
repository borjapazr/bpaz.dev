export interface Builder {
  /** The name of a model, as any editor shows who else is in the document. */
  readonly name: string;
  readonly colour: string;
}

/** The five agents that build Galicia. Changing a name here is changing it in the entrance. */
export const builders: readonly Builder[] = [
  { name: 'Claude Opus 5.6', colour: '#f2a07b' },
  { name: 'GPT-6 Astra', colour: '#8fe0c0' },
  { name: 'Gemini 4 Argon', colour: '#8fb8ff' },
  { name: 'Claude Opus 5.5', colour: '#ffcf5c' },
  { name: 'Kimi K3.1 Pro', colour: '#e7a6f0' },
];
