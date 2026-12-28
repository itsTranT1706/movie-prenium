export interface FetchOpts {
  retries?: number;
  timeoutMs?: number;
  baseDelayMs?: number;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}
const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function fetchJson<T>(url: string, o: FetchOpts = {}): Promise<T | null> {
  const { retries = 4, timeoutMs = 20000, baseDelayMs = 500, fetchImpl = fetch, sleep = defaultSleep } = o;
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    let delay = baseDelayMs * 2 ** attempt;
    try {
      const r = await fetchImpl(url, {
        signal: AbortSignal.timeout(timeoutMs),
        headers: { accept: 'application/json' },
      });
      if (r.status === 404) return null;
      if (r.ok) return (await r.json()) as T;
      if (r.status === 429 || r.status >= 500) {
        const ra = Number(r.headers.get('retry-after'));
        if (ra > 0) delay = ra * 1000;
        lastErr = new Error(`HTTP ${r.status}`);
      } else {
        throw new Error(`HTTP ${r.status} ${url.replace(/api_key=[^&]+/, 'api_key=***')}`);
      }
    } catch (e) {
      if (e instanceof Error && /^HTTP 4\d\d/.test(e.message) && !/HTTP 429/.test(e.message)) throw e;
      lastErr = e;
    }
    if (attempt < retries) await sleep(delay);
  }
  throw new Error(`Failed after retries: ${(lastErr as Error)?.message ?? lastErr}`);
}

export class RateLimiter {
  private next = 0;
  constructor(
    private readonly ratePerSec: number,
    private readonly now: () => number = Date.now,
    private readonly sleep: (ms: number) => Promise<void> = defaultSleep,
  ) {}
  async wait(): Promise<void> {
    const gap = 1000 / this.ratePerSec;
    const t = this.now();
    const start = Math.max(t, this.next);
    this.next = start + gap;
    if (start > t) await this.sleep(start - t);
  }
}
