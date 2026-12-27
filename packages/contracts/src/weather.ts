import { z } from 'zod';

/** What the sky of the map can be like. */
export const weatherIds = ['clear', 'clouds', 'drizzle', 'rain', 'fog', 'storm'] as const;

export const weatherIdSchema = z.enum(weatherIds);
export type WeatherId = z.infer<typeof weatherIdSchema>;

/** The moments of a day that somebody asks for by name. What hour each one is depends on the day. */
export const momentSchema = z.enum(['sunrise', 'midday', 'sunset', 'night']);
export type MomentOfDay = z.infer<typeof momentSchema>;
