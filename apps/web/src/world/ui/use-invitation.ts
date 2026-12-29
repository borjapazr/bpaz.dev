import { useHydrated } from '@tanstack/react-router';

import { visitMemory } from './memories.ts';
import { useMemory } from './memory.ts';

/** Whether to offer this visitor to show them around: only once, and only when the page knows who they are. */
export function useInvitation(): boolean {
  const isHydrated = useHydrated();
  const wasOffered = useMemory(visitMemory).length > 0;
  return isHydrated && !wasOffered;
}
