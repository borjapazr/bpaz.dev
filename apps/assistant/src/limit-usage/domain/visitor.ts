import { isIPv6 } from 'node:net';

/** The four groups of the beginning, which are what a house or a server has. The other four are for it to play with. */
const ofTheHouse = 4;

const groups = (part: string | undefined): string[] => (part ? part.split(':') : []);

/**
 * Who is calling, for the limits. Whoever has an address of IPv6 has so many that they could come with another one each
 * time: all the ones of the same block are the same visitor.
 */
export function visitorOf(address: string | undefined): string {
  const said = address?.trim().toLowerCase() ?? '';
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(said)?.[1];
  if (mapped) return mapped;
  if (!isIPv6(said)) return said || 'local';
  const [before = '', after] = said.split('%')[0]?.split('::') ?? [];
  const [first, last] = [groups(before), groups(after)];
  const missing = after === undefined ? 0 : 8 - first.length - last.length;
  const whole = [...first, ...Array.from({ length: missing }, () => '0'), ...last];
  return `${whole
    .slice(0, ofTheHouse)
    .map((group) => group.replace(/^0+(?=.)/, ''))
    .join(':')}::/64`;
}
