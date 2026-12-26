export interface Limits {
  readonly perVisitorPerDay: number;
  readonly perVisitorPerMinute: number;
  readonly dollarsPerDay: number;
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
}

export function costOf(
  usage: { readonly inputTokens: number; readonly outputTokens: number },
  prices: Prices,
): number {
  return (usage.inputTokens * prices.input + usage.outputTokens * prices.output) / 1_000_000;
}

export function isWithin(spent: Spent, limits: Limits): boolean {
  return (
    spent.today < limits.perVisitorPerDay &&
    spent.lastMinute < limits.perVisitorPerMinute &&
    spent.dollarsToday < limits.dollarsPerDay
  );
}
