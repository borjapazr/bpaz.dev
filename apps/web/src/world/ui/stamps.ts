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
  stones: { ink: '#4d5a52', frame: 'p' },
  fiesta: { ink: '#b03060', frame: 'd' },
  ordes: { ink: '#2a5a9a', frame: 'o' },
  workshop: { ink: '#1c4f8a', frame: 'h' },
  greens: { ink: '#3a7a34', frame: 'o' },
  lp45: { ink: '#7a2f9a', frame: 'c' },
  santiago: { ink: '#7c2f3a', frame: 'c' },
  arteixo: { ink: '#23272b', frame: 'd' },
  coruna: { ink: '#1c5a78', frame: 'd' },
  vigo: { ink: '#1f7a5a', frame: 'p' },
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
