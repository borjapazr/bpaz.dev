import type { StampId } from '@bpaz/contracts';

/** Its ink, and the shape round it: the drawings are in `public/stamps.svg`. */
interface StampLook {
  readonly ink: string;
  readonly frame: 'c' | 'd' | 'h' | 'o' | 'p';
}

export const stampLooks: Readonly<Record<StampId, StampLook>> = {
  borja: { ink: '#16324a', frame: 'c' },
  lighthouse: { ink: '#a3341f', frame: 'd' },
  harbour: { ink: '#17617a', frame: 'c' },
  frades: { ink: '#2f6b35', frame: 'o' },
  house: { ink: '#b4553c', frame: 'p' },
  hairdressers: { ink: '#a23a6b', frame: 'o' },
  farm: { ink: '#2b5f8a', frame: 'h' },
  horreo: { ink: '#8a4b1c', frame: 'p' },
  cornfield: { ink: '#7d690f', frame: 'p' },
  meadow: { ink: '#4a7a2f', frame: 'c' },
  brother: { ink: '#b5522a', frame: 'd' },
  'bus-stop': { ink: '#1f6f63', frame: 'h' },
  mill: { ink: '#5a5243', frame: 'p' },
  fiesta: { ink: '#b03060', frame: 'd' },
  ordes: { ink: '#2a5a9a', frame: 'o' },
  alameda: { ink: '#2f6d4a', frame: 'c' },
  murals: { ink: '#0f6a66', frame: 'h' },
  workshop: { ink: '#1c4f8a', frame: 'h' },
  greens: { ink: '#3a7a34', frame: 'o' },
  lp45: { ink: '#7a2f9a', frame: 'c' },
  santiago: { ink: '#7c2f3a', frame: 'c' },
  inditex: { ink: '#23272b', frame: 'd' },
  arteixo: { ink: '#1f6f86', frame: 'c' },
  plexus: { ink: '#1f7a3e', frame: 'h' },
  coruna: { ink: '#2a6f97', frame: 'p' },
  tower: { ink: '#1c5a78', frame: 'd' },
  riazor: { ink: '#1b4fa3', frame: 'c' },
  'san-anton': { ink: '#7a5528', frame: 'o' },
  vigo: { ink: '#1f7a5a', frame: 'p' },
  cuvi: { ink: '#5a5f66', frame: 'p' },
  teleco: { ink: '#8a2230', frame: 'd' },
  gradiant: { ink: '#0f6e8c', frame: 'h' },
  rande: { ink: '#3b4a57', frame: 'p' },
  cies: { ink: '#17757a', frame: 'c' },
  furancho: { ink: '#7a2348', frame: 'o' },
  hillfort: { ink: '#6b5a3a', frame: 'p' },
  terraces: { ink: '#5a3a86', frame: 'o' },
  antenna: { ink: '#3d3f8f', frame: 'h' },
  'mr-mars': { ink: '#b5431f', frame: 'c' },
  copita: { ink: '#5c6272', frame: 'c' },
  octopus: { ink: '#a3341f', frame: 'd' },
  bikes: { ink: '#2b3f8f', frame: 'o' },
};

/** Nobody stamps straight. Each one has its own turn, always the same: up to nine degrees. */
export const turnOf = (id: StampId): number =>
  (Array.from(id, (letter) => letter.codePointAt(0) ?? 0).reduce((sum, code) => sum + code, 0) %
    19) -
  9;
