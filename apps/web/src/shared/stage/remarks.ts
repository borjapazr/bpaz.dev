type Listener = (said: string) => void;

const listeners = new Set<Listener>();

/**
 * What Jen has to say about something that happens on the map. The map and Jen do not know each other:
 * one tells it here, and she says it if she is not busy.
 */
export const remarks = {
  make(said: string): void {
    for (const listener of listeners) listener(said);
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
