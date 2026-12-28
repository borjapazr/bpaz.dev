import type { Shot } from './shot.ts';

/** A question to Jen, and what the site says about it: the same words as on the page about him. */
export interface Asking {
  readonly question: string;
  readonly answer: string;
  /** When the question is sent, when she starts to answer, and how long it takes her. */
  readonly presses: number;
  readonly answers: number;
  readonly says: number;
  /** What somebody goes over with a yellow pen, once it has been said. */
  readonly marks?: readonly string[];
}

declare global {
  interface Window {
    /** What Jen has said so far, and whether that is all. Put there by `answerByHand`. */
    sayNext(text: string, isWhole: boolean): void;
  }
}

/**
 * Runs in the page. The answer of a model never takes the same time twice, so here the words come when
 * the script says, through the same events of AG-UI.
 */
function answerByHand(): void {
  const askTheServer = window.fetch.bind(window);
  let send: ((event: object) => void) | null = null;
  let said = '';
  let isOver = false;
  window.fetch = (input, init) => {
    const address = input instanceof Request ? input.url : input.toString();
    if (!address.endsWith('/api/agent')) return askTheServer(input, init);
    const words = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(stream) {
        send = (event) => {
          stream.enqueue(words.encode(`data: ${JSON.stringify(event)}\n\n`));
        };
      },
    });
    return Promise.resolve(new Response(body, { status: 200 }));
  };
  window.sayNext = (text, isWhole) => {
    if (isOver) return;
    if (said === '') send?.({ type: 'TEXT_MESSAGE_START' });
    send?.({ type: 'TEXT_MESSAGE_CONTENT', delta: text.slice(said.length) });
    said = text;
    if (!isWhole) return;
    isOver = true;
    const citations = [{ id: 'place:inditex', title: 'Inditex', href: '/es/world/inditex' }];
    const result = { text, citations, source: 'model' };
    send?.({ type: 'RUN_FINISHED', result });
  };
}

/** Runs in the page. Goes over some words with a yellow pen: from 0, none, to 1, all of them. */
function goOver({ marks, done }: { marks: readonly string[]; done: number }): void {
  const paragraphs = document.querySelectorAll('[role="log"] [data-from="jen"] p');
  const said = paragraphs[paragraphs.length - 1];
  if (!said) return;
  const letters: [Node, number][] = [];
  const walker = document.createTreeWalker(said, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (let at = 0; at < (node.textContent ?? '').length; at++) letters.push([node, at]);
  }
  const text = said.textContent ?? '';
  let left = done * marks.reduce((sum, { length }) => sum + length, 0);
  const ranges = marks.flatMap((mark) => {
    const from = text.indexOf(mark);
    const count = Math.min(mark.length, Math.floor(left));
    left -= mark.length;
    const [first, last] = [letters[from], letters[from + count - 1]];
    if (from < 0 || count < 1 || !first || !last) return [];
    const range = new Range();
    range.setStart(...first);
    range.setEnd(last[0], last[1] + 1);
    return [range];
  });
  CSS.highlights.set('pen', new Highlight(...ranges));
}

/** Somebody writes to Jen, and she answers. With a negative `presses`, they had already asked. */
export function askJen({
  question,
  answer,
  presses,
  answers,
  says,
  marks = [],
}: Asking): Required<Pick<Shot, 'prepare' | 'act'>> {
  return {
    async prepare(film) {
      const { page } = film;
      await page.evaluate(answerByHand);
      await page.addStyleTag({
        content: '::highlight(pen) { color: #0b1f63; background: #ffcd2e; }',
      });
      await film.wait(2);
      await page.getByRole('button', { name: 'Jen, la urraca' }).first().click();
      const field = page.getByRole('textbox', { name: 'Pregúntale a Jen' }).first();
      await field.waitFor();
      await film.wait(1.5);
      if (presses >= 0) return;
      await field.fill(question);
      await field.press('Enter');
      await film.wait(0.6);
    },
    async act({ page }, seconds, isMoment) {
      const field = page.getByRole('textbox', { name: 'Pregúntale a Jen' }).first();
      if (presses > 0 && seconds < presses) {
        const typed = Math.round((seconds / (presses - 0.15)) * question.length);
        await field.fill(question.slice(0, Math.max(0, typed)));
      } else if (presses > 0 && isMoment(presses)) await field.press('Enter');
      const said = Math.min(1, (seconds - answers) / says);
      if (said <= 0) return;
      await page.evaluate(
        ({ text, isWhole }) => {
          window.sayNext(text, isWhole);
        },
        { text: answer.slice(0, Math.round(said * answer.length)), isWhole: said === 1 },
      );
      // Her words take a moment to be on the paper
      const done = Math.min(1, Math.max(0, (seconds - answers - says - 0.9) / 1.1));
      if (done > 0 && marks.length > 0) await page.evaluate(goOver, { marks, done });
    },
  };
}
