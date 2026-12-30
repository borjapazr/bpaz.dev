import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);

/** In LUFS, which is how loud something is for an ear and not for a machine. */
export interface Loudness {
  /** From its beginning to its end. It is how a place or a piece of music is felt. */
  readonly whole: number;
  /** Its loudest 400 milliseconds. It is how a blow is felt: what comes after is only its echo. */
  readonly blow: number;
}
export interface Heard {
  readonly loud: Loudness;
  /** What is left of it on the speaker of a phone, that plays nothing under some 300 hertz. */
  readonly onAPhone: Loudness;
}

const quiet = -70;
const nowhere = '-map [end] -f null -'.split(' ');
const number = (text: string | undefined) => Math.max(quiet, Number(text ?? quiet) || quiet);

/** Asks FFmpeg how loud something is. `made` is a filter that ends in `[made]`. */
async function measure(inputs: readonly string[], made: string, cwd?: string): Promise<Loudness> {
  const { stderr } = await run(
    'ffmpeg',
    [
      '-hide_banner',
      '-nostats',
      ...inputs,
      '-filter_complex',
      `${made};[made]ebur128[end]`,
      ...nowhere,
    ],
    { cwd, maxBuffer: 32 * 1024 * 1024 },
  );
  const moments = [...stderr.matchAll(/ M:\s*(-?[\d.]+|-inf|nan)/g)].map(([, one]) => number(one));
  const summary = stderr.slice(stderr.lastIndexOf('Summary:'));
  return {
    whole: number(/I:\s+(-?[\d.]+) LUFS/.exec(summary)?.[1]),
    blow: Math.max(quiet, ...moments),
  };
}

const small = 'highpass=f=300,highpass=f=300';

export async function listen(
  inputs: readonly string[],
  made = '[0:a]anull[made]',
  cwd?: string,
): Promise<Heard> {
  const [loud, onAPhone] = await Promise.all([
    measure(inputs, made, cwd),
    measure(inputs, `${made.replace(/\[made\]$/, '[all]')};[all]${small}[made]`, cwd),
  ]);
  return { loud, onAPhone };
}

const power = (loud: number) => 10 ** (loud / 10);
/** Even what is very clear loses this much on a phone. */
const alwaysLost = 2;

/**
 * How loud a blow is for everybody: half of them have a phone. A stone that falls was as loud as the rest on a computer,
 * and on a phone nobody heard it.
 */
export function forEverybody({ loud, onAPhone }: Heard): number {
  return 10 * Math.log10((power(loud.blow) + power(onAPhone.blow + alwaysLost)) / 2);
}
