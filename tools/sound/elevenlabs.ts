/**
 * Whoever makes the sounds: everything that is particular to them is here, and nothing else knows it.
 * Another one only has to offer the same two functions.
 *
 * Effects: https://elevenlabs.io/docs/api-reference/text-to-sound-effects/convert
 * Music: https://elevenlabs.io/docs/api-reference/music/compose
 */
import { setTimeout as sleep } from 'node:timers/promises';

import { z } from 'zod';

const server = 'https://api.elevenlabs.io/v1';
const [effectModel, musicModel] = ['eleven_text_to_sound_v3', 'music_v2_5'];
/** Credits for each second, measured on 29 December 2026: what the account had before and after three hundred takes. */
export const prices = { effect: 11, music: 13.75 } as const;

function keyOf(): string {
  const key = process.env['ELEVENLABS_API_KEY'];
  if (key) return key;
  throw new Error('There is no ELEVENLABS_API_KEY. Put it in `.env`, that Git does not see');
}

async function ask(path: string, body: unknown): Promise<Buffer> {
  for (let attempt = 1; ; attempt++) {
    // One after another: they do not let many at once, and nobody is in a hurry
    // eslint-disable-next-line no-await-in-loop
    const response = await fetch(`${server}/${path}`, {
      method: 'POST',
      headers: { 'xi-api-key': keyOf(), 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    // eslint-disable-next-line no-await-in-loop
    if (response.ok) return Buffer.from(await response.arrayBuffer());
    const isBusy = response.status === 429 || response.status >= 500;
    if (!isBusy || attempt > 4) {
      // eslint-disable-next-line no-await-in-loop
      throw new Error(`${response.status}: ${(await response.text()).slice(0, 400)}`);
    }
    // eslint-disable-next-line no-await-in-loop
    await sleep(attempt * 4000);
  }
}

export interface Effect {
  readonly text: string;
  readonly seconds: number;
  readonly close: number;
  readonly isLoop: boolean;
}

export const makeEffect = ({ text, seconds, close, isLoop }: Effect): Promise<Buffer> =>
  ask('sound-generation?output_format=mp3_44100_192', {
    text,
    duration_seconds: seconds,
    prompt_influence: close,
    loop: isLoop,
    model_id: effectModel,
  });

/** A stretch of a piece of music: how long it is, what it has and what it does not. */
export interface Stretch {
  readonly text: string;
  readonly seconds: number;
  readonly styles: readonly string[];
  readonly avoid?: readonly string[];
  /** How much it takes after what is round it. All that it can, unless it is something else. */
  readonly follows?: 'low' | 'medium';
  /** The part of another piece that it takes after, in seconds, and how much. See `bringMusic`. */
  readonly like?: { readonly from: number; readonly to: number; readonly strength: 'low' | 'high' };
}

/** `song` is the one that its stretches take after, if they say that they do. */
export const makeMusic = (stretches: readonly Stretch[], song?: string): Promise<Buffer> =>
  ask('music?output_format=mp3_48000_192', {
    model_id: musicModel,
    composition_plan: {
      chunks: stretches.map(({ text, seconds, styles, avoid = [], follows = 'high', like }) => ({
        text,
        duration_ms: Math.round(seconds * 1000),
        positive_styles: styles,
        negative_styles: avoid,
        ...(song && like
          ? {
              conditioning_ref: {
                song_id: song,
                range: { start_ms: like.from * 1000, end_ms: like.to * 1000 },
              },
              condition_strength: like.strength,
            }
          : { context_adherence: follows }),
      })),
    },
  });

/** Leaves a piece of ours in the studio, to go on from it. Gives back its name there. */
export async function bringMusic(piece: Uint8Array<ArrayBuffer>): Promise<string> {
  const form = new FormData();
  form.append('file', new Blob([piece], { type: 'audio/mpeg' }), 'piece.mp3');
  const response = await fetch(`${server}/music/upload`, {
    method: 'POST',
    headers: { 'xi-api-key': keyOf() },
    body: form,
  });
  if (!response.ok) throw new Error(`${response.status}: ${(await response.text()).slice(0, 400)}`);
  return z.object({ song_id: z.string() }).parse(await response.json()).song_id;
}
