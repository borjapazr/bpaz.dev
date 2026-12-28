import { createHmac, randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

import type { Allowance } from '../../answer-question/application/ports.ts';
import { costOf, dearest, isWithin, type Limits, type Prices } from '../domain/limits.ts';

interface Options {
  readonly file: string;
  readonly limits: Limits;
  readonly prices: Prices;
  readonly now?: () => Date;
}

/**
 * Counts questions and money. No address is ever stored: each visitor is a hash whose salt lives
 * in memory and changes every day, so yesterday cannot be joined with today.
 */
export function createSqliteAllowance({
  file,
  limits,
  prices,
  now = () => new Date(),
}: Options): Allowance & { close(): void } {
  const database = new DatabaseSync(file);
  database.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS question (
      day TEXT NOT NULL,
      at INTEGER NOT NULL,
      visitor TEXT NOT NULL,
      dollars REAL NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS question_by_visitor ON question (day, visitor, at);
  `);
  const insert = database.prepare('INSERT INTO question VALUES (?, ?, ?, ?)');
  const settle = database.prepare('UPDATE question SET dollars = ? WHERE rowid = ?');
  const forget = database.prepare('DELETE FROM question WHERE day < ?');
  const count = database.prepare(
    'SELECT count(*) AS today, coalesce(sum(at > ?), 0) AS lastMinute FROM question WHERE day = ? AND visitor = ?',
  );
  const total = database.prepare(
    'SELECT coalesce(sum(dollars), 0) AS dollarsToday FROM question WHERE day = ?',
  );

  let salt = { day: '', value: randomBytes(32) };
  function identify(visitor: string): { day: string; hash: string; at: number } {
    const moment = now();
    const day = moment.toISOString().slice(0, 10);
    if (salt.day !== day) {
      salt = { day, value: randomBytes(32) };
      forget.run(day);
    }
    const hash = createHmac('sha256', salt.value).update(visitor).digest('base64url');
    return { day, hash, at: moment.getTime() };
  }

  /** How many are being answered. Who restarts the server also ends them. */
  let talking = 0;

  return {
    // From looking to writing it down nobody else can come in: there is no waiting in between
    reserve(visitor) {
      const { day, hash, at } = identify(visitor);
      const visits = count.get(at - 60_000, day, hash);
      const money = total.get(day);
      const spent = {
        today: Number(visits?.['today']),
        lastMinute: Number(visits?.['lastMinute']),
        dollarsToday: Number(money?.['dollarsToday']),
        now: talking,
      };
      if (!isWithin(spent, limits)) return null;
      const { lastInsertRowid } = insert.run(day, at, hash, costOf(dearest, prices));
      talking++;
      let isHere = true;
      return {
        settle(usage) {
          settle.run(costOf(usage, prices), lastInsertRowid);
        },
        leave() {
          if (isHere) talking--;
          isHere = false;
        },
      };
    },
    close() {
      database.close();
    },
  };
}
