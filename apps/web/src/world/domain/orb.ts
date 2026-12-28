/** When the sun comes up and when it goes down, in hours. */
export interface Daylight {
  readonly rises: number;
  readonly sets: number;
}

/** What is up there at an hour, and how high: from 0, on the horizon, to 1, as high as it gets. */
export interface Orb {
  readonly what: 'sun' | 'moon';
  readonly height: number;
}

/** The sun goes over the day and the moon over the night. When one of them goes down the other comes up. */
export function orbAt(hour: number, { rises, sets }: Daylight): Orb {
  const isDay = hour >= rises && hour <= sets;
  const day = sets - rises;
  const passed = isDay ? (hour - rises) / day : ((hour - sets + 24) % 24) / (24 - day);
  return { what: isDay ? 'sun' : 'moon', height: Math.max(0, Math.sin(Math.PI * passed)) };
}
