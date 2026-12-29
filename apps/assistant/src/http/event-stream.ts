/** What happens, one by one, for whoever listens: https://html.spec.whatwg.org/multipage/server-sent-events.html. */
export function eventStream(events: AsyncIterable<object>): Response {
  const encoder = new TextEncoder();
  async function* lines() {
    for await (const event of events) yield encoder.encode(`data: ${JSON.stringify(event)}\n\n`);
  }
  return new Response(ReadableStream.from(lines()), {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      // Her words go one by one, and whoever is in the middle has to let them go as they come: with nothing kept,
      // nothing packed and no waiting until the end
      'cache-control': 'no-store, no-transform',
      'x-accel-buffering': 'no',
    },
  });
}
