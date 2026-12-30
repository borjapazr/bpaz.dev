/** With so many waiting the card has work, and one more would only make the queue longer. */
const enough = 3;
/** And if the first of them has been waiting for this, in milliseconds, it is not that the news comes late. */
const tooLong = 60;

/** What of WebGL 2 it uses. */
type Card = Pick<
  WebGL2RenderingContext,
  | 'deleteSync'
  | 'fenceSync'
  | 'getSyncParameter'
  | 'SIGNALED'
  | 'SYNC_GPU_COMMANDS_COMPLETE'
  | 'SYNC_STATUS'
>;

export interface Backlog {
  /** A drawing has just been asked for. */
  asked(now: number): void;
  /** The card has not finished what it was asked for. */
  isBehind(now: number): boolean;
  /** Nobody is going to look at the marks that are left. */
  forget(): void;
}

/**
 * The drawings that the card has still to do. It takes whatever it is asked for at once, and does it later: a slow one
 * seems quick until its queue is full, and then the page waits for all of it. With a mark after each drawing it is known
 * when it has been done, without making anybody wait.
 */
export function createBacklog(card: Card): Backlog {
  const waiting: { readonly mark: WebGLSync; readonly since: number }[] = [];
  return {
    asked(now) {
      const mark = card.fenceSync(card.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (mark) waiting.push({ mark, since: now });
    },
    isBehind(now) {
      for (let first = waiting[0]; first; first = waiting[0]) {
        if (card.getSyncParameter(first.mark, card.SYNC_STATUS) !== card.SIGNALED) break;
        card.deleteSync(first.mark);
        waiting.shift();
      }
      const [first] = waiting;
      return waiting.length >= enough && first !== undefined && now - first.since > tooLong;
    },
    forget() {
      for (const { mark } of waiting.splice(0)) card.deleteSync(mark);
    },
  };
}
