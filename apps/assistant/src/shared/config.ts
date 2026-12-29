import { z } from 'zod';

const numberFrom = (fallback: number) => z.coerce.number().positive().default(fallback);

const schema = z.object({
  PORT: numberFrom(3001),
  DATABASE_FILE: z.string().default('assistant.sqlite'),
  /** `provider/model`. Without it, or without the key of its provider, Jen only searches. */
  JEN_MODEL: z.string().includes('/').optional(),
  JEN_INPUT_PRICE: numberFrom(0.1),
  JEN_OUTPUT_PRICE: numberFrom(0.5),
  JEN_DOLLARS_PER_DAY: numberFrom(0.35),
  JEN_QUESTIONS_PER_DAY: numberFrom(20),
  JEN_QUESTIONS_PER_MINUTE: numberFrom(4),
  /** Answered by the model at the same time, among everybody. */
  JEN_QUESTIONS_AT_ONCE: numberFrom(6),
  /** Calls of any kind in a minute, to any door: for each visitor, and among everybody. */
  CALLS_PER_MINUTE: numberFrom(60),
  CALLS_PER_MINUTE_OF_EVERYBODY: numberFrom(1200),
});

export type Config = z.infer<typeof schema>;

export function readConfig(environment: NodeJS.ProcessEnv): Config {
  return schema.parse(environment);
}
