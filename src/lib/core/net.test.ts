import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Antwort, die alle `everyMs` ein Stück liefert */
function slow(chunks: string[], everyMs: number, signal?: AbortSignal | null): Response {
  let i = 0;
  const body = new ReadableStream<Uint8Array>({
    start: (c) => signal?.addEventListener("abort", () => c.error(new Error("abgebrochen"))),
    pull: (c) =>
      new Promise((done) =>
        setTimeout(() => {
          if (signal?.aborted) return done();
          if (i < chunks.length) c.enqueue(new TextEncoder().encode(chunks[i++]));
          else c.close();
          done();
        }, everyMs),
      ),
  });
  return new Response(body);
}

describe("httpRead mit readText", () => {
  let every = 0;
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetModules();
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => slow(["[1,", "2,", "3]"], every, init.signal));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const load = async () => {
    const { httpRead, readText } = await import("./net");
    const result = httpRead("https://x.ccc.de/", { timeoutMs: 1000 }, async (res, alive) => JSON.parse(await readText(res, alive))).catch((e: Error) => e.name);
    await vi.advanceTimersByTimeAsync(20_000);
    return result;
  };

  it("langsam, aber stetig: insgesamt länger als die Zeitgrenze und trotzdem fertig", async () => {
    every = 800;
    expect(await load()).toEqual([1, 2, 3]);
  });
  it("bricht ab, wenn nichts mehr kommt", async () => {
    every = 1500;
    expect(await load()).toBe("TimeoutError");
  });
});
