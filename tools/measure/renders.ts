/**
 * Says what React draws again with each thing that somebody does, and what of it was for nothing: the same things came in and
 * nothing of its own had changed. It fails when something is drawn while nobody has asked for anything, which is what a
 * phone feels: the map, the page that goes down and the mouse are none of its business.
 *
 * It is what React Scan counts. To see it with one's own eyes, with a frame round each thing that is drawn:
 * `pnpm dlx react-scan http://localhost:3000`.
 *
 * Usage: `pnpm dev` in another terminal, and `pnpm measure:renders [http://localhost:3000]`. The built site has no names.
 */
import { chromium, type Page } from '@playwright/test';

const [site = 'http://localhost:3000'] = process.argv.slice(2);

/** What is read here of how React keeps a component. It is what its own tools read. */
interface Fiber {
  readonly tag: number;
  readonly flags: number;
  readonly type: unknown;
  readonly alternate: Fiber | null;
  readonly child: Fiber | null;
  readonly sibling: Fiber | null;
  readonly memoizedProps: Readonly<Record<string, unknown>> | null;
  readonly memoizedState: Hook | null;
  readonly dependencies: { readonly firstContext: Context | null } | null;
}
interface Hook {
  readonly memoizedState: unknown;
  readonly queue: unknown;
  readonly next: Hook | null;
}
interface Context {
  readonly memoizedValue: unknown;
  readonly next: Context | null;
}
interface Drawn {
  readonly name: string;
  readonly times: number;
  readonly forNothing: number;
}
declare global {
  interface Window {
    /** What has been drawn since the last time that somebody asked. */
    takeDrawn: () => readonly Drawn[];
  }
}

/** Runs inside of the page, before React. It listens where the tools of React do. */
/* oxlint-disable unicorn/consistent-function-scoping -- all of it travels to the page, in one piece */
function listen(): void {
  /** A function, a class, or either of them with `memo` or `forwardRef`. */
  const components = new Set([0, 1, 11, 14, 15]);
  const drew = 1;
  let drawn = new Map<string, { times: number; forNothing: number }>();
  const nameOf = ({ type }: Fiber): string => {
    const inside = typeof type === 'object' && type !== null && 'type' in type ? type.type : type;
    return typeof inside === 'function' ? inside.name : 'somebody';
  };
  const isSame = (one: Fiber['memoizedProps'], other: Fiber['memoizedProps']): boolean =>
    Object.keys({ ...one, ...other }).every((key) => Object.is(one?.[key], other?.[key]));
  function hasChanged(now: Fiber, before: Fiber): boolean {
    if (!isSame(now.memoizedProps, before.memoizedProps)) return true;
    let [hook, old] = [now.memoizedState, before.memoizedState];
    for (; hook && old; hook = hook.next, old = old.next)
      if (hook.queue && !Object.is(hook.memoizedState, old.memoizedState)) return true;
    let [context, was] = [now.dependencies?.firstContext, before.dependencies?.firstContext];
    for (; context && was; context = context.next, was = was.next)
      if (!Object.is(context.memoizedValue, was.memoizedValue)) return true;
    return false;
  }
  function visit(fiber: Fiber): void {
    const before = fiber.alternate;
    if (components.has(fiber.tag) && (fiber.flags & drew) !== 0) {
      const name = nameOf(fiber);
      const { times, forNothing } = drawn.get(name) ?? { times: 0, forNothing: 0 };
      const isForNothing = before !== null && !hasChanged(fiber, before);
      drawn.set(name, { times: times + 1, forNothing: forNothing + Number(isForNothing) });
    }
    // What React has not looked into is the same as it was
    if (before?.child === fiber.child) return;
    for (let child = fiber.child; child; child = child.sibling) visit(child);
  }
  window.takeDrawn = () => {
    const all = [...drawn].map(([name, { times, forNothing }]) => ({ name, times, forNothing }));
    drawn = new Map();
    return all;
  };
  Object.assign(window, {
    __REACT_DEVTOOLS_GLOBAL_HOOK__: {
      supportsFiber: true,
      renderers: new Map(),
      inject: () => 1,
      onScheduleFiberRoot() {},
      onCommitFiberUnmount() {},
      onPostCommitFiberRoot() {},
      onCommitFiberRoot(_: number, root: { readonly current: Fiber }) {
        visit(root.current);
      },
    },
  });
}

/* oxlint-enable unicorn/consistent-function-scoping */

const complaints: string[] = [];

/** Does something, and says what has been drawn for it. `most` is how much of it may be for nothing. */
async function step(page: Page, what: string, most: number, act: () => Promise<unknown>) {
  await page.waitForTimeout(400);
  await page.evaluate(() => window.takeDrawn());
  await act();
  await page.waitForTimeout(900);
  const drawn = await page.evaluate(() => window.takeDrawn());
  const [times, idle] = [
    drawn.reduce((sum, one) => sum + one.times, 0),
    drawn.reduce((sum, one) => sum + one.forNothing, 0),
  ];
  const who = drawn
    .filter(({ forNothing }) => forNothing > 0)
    .toSorted((one, other) => other.forNothing - one.forNothing)
    .slice(0, 5)
    .map(({ name, forNothing }) => `${name} ${forNothing}`);
  const isTooMuch = idle > most;
  if (isTooMuch) complaints.push(`${what}: ${idle} for nothing, over ${most}`);
  console.log(
    `  ${what.padEnd(34)}${String(times).padStart(4)} drawn, ${String(idle).padStart(3)} for nothing${isTooMuch ? '   TOO MANY' : ''}  ${who.join(', ')}`,
  );
}

const wheel = async (page: Page, turns: number, each: number) => {
  for (let turn = 0; turn < turns; turn++) {
    /* oxlint-disable no-await-in-loop -- one after another, as a hand does */
    await page.mouse.wheel(0, turn < turns / 2 ? each : -each);
    await page.waitForTimeout(40);
    /* oxlint-enable no-await-in-loop */
  }
};
const overEverything = async (page: Page) => {
  await page.mouse.move(200, 200);
  await page.mouse.move(1150, 620, { steps: 40 });
};
const go = async (page: Page, path: string) => {
  await page.evaluate((to) => {
    history.pushState({}, '', to);
  }, path);
  await page.waitForTimeout(1600);
};

const browser = await chromium.launch({ channel: 'chromium' });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.addInitScript(() => {
  localStorage.setItem('entrance', 'seen');
  localStorage.setItem('visit', '["offered"]');
  localStorage.setItem('sound', 'off');
});
await context.addInitScript(listen);

const pages = async () => {
  const page = await context.newPage();
  await page.goto(`${site}/es`);
  await page.waitForTimeout(3500);
  console.log('\nthe pages');
  await step(page, 'nobody does anything', 0, async () => page.waitForTimeout(2000));
  await step(page, 'the page goes down and up', 0, async () => wheel(page, 24, 400));
  await step(page, 'the mouse goes over everything', 0, async () => overEverything(page));
  await step(page, 'the theme changes', 0, async () =>
    page.getByRole('button', { name: 'Ver en oscuro' }).first().click(),
  );
  await step(page, 'Jen opens', 15, async () =>
    page.getByRole('button', { name: 'Jen, la urraca' }).click(),
  );
  await step(page, 'somebody writes to her', 5, async () =>
    page
      .getByRole('textbox', { name: 'Pregúntale a Jen' })
      .pressSequentially('qué es un hórreo', { delay: 25 }),
  );
  await page.keyboard.press('Escape');
  await page.goto(`${site}/es/writing/how-this-site-was-made`);
  await page.waitForTimeout(2500);
  await step(page, 'an article is read', 0, async () => wheel(page, 30, 500));
};
const map = async () => {
  const page = await context.newPage();
  await page.goto(`${site}/es/world`);
  await page.locator('[data-state="complete"]').waitFor({ state: 'attached', timeout: 90_000 });
  await page.waitForTimeout(3000);
  console.log('\nthe map');
  await step(page, 'nobody does anything', 0, async () => page.waitForTimeout(3000));
  await step(page, 'it is turned', 30, async () => {
    await page.mouse.move(700, 450);
    await page.mouse.down();
    await page.mouse.move(940, 510, { steps: 30 });
    await page.mouse.up();
  });
  await step(page, 'nearer and farther', 0, async () => wheel(page, 16, 200));
  await step(page, 'the mouse goes over everything', 0, async () => overEverything(page));
  await step(page, 'somebody goes to a place', 40, async () => go(page, '/es/world/vigo'));
  await step(page, 'it gets dark', 50, async () => go(page, '/es/world/vigo?moment=night'));
};
await pages();
await map();
await browser.close();
console.log(
  complaints.length > 0
    ? `\nDRAWN FOR NOTHING\n  ${complaints.join('\n  ')}`
    : '\nReact only draws what changes',
);
process.exitCode = complaints.length > 0 ? 1 : 0;
