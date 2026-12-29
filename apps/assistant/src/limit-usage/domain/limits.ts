export interface Limits {
  readonly perVisitorPerDay: number;
  readonly perVisitorPerMinute: number;
  readonly dollarsPerDay: number;
  /** Questions being answered by the model at the same time, among everybody. */
  readonly atOnce: number;
}

export interface Prices {
  /** Dollars per million tokens. */
  readonly input: number;
  readonly output: number;
}

export interface Spent {
  readonly today: number;
  readonly lastMinute: number;
  readonly dollarsToday: number;
  readonly now: number;
}

export function costOf(
  usage: { readonly inputTokens: number; readonly outputTokens: number },
  prices: Prices,
): number {
  return (usage.inputTokens * prices.input + usage.outputTokens * prices.output) / 1_000_000;
}

/**
 * What a question may come to cost: four turns with all the sources and the longest answer of each. It is kept before
 * asking and put right afterwards. Counting only at the end, a thousand questions at once would all find the till full.
 */
export const dearest = { inputTokens: 32_000, outputTokens: 4000 } as const;

export function isWithin(spent: Spent, limits: Limits): boolean {
  return (
    spent.today < limits.perVisitorPerDay &&
    spent.lastMinute < limits.perVisitorPerMinute &&
    spent.dollarsToday < limits.dollarsPerDay &&
    spent.now < limits.atOnce
  );
}
