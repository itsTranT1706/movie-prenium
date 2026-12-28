import { fetchJson, RateLimiter } from './http';

const res = (status: number, body: unknown = {}, headers: Record<string, string> = {}) =>
  ({
    status,
    ok: status >= 200 && status < 300,
    headers: { get: (k: string) => headers[k.toLowerCase()] ?? null },
    json: async () => body,
  }) as unknown as Response;

describe('fetchJson', () => {
  const sleep = jest.fn(async (_ms: number) => {});
  beforeEach(() => sleep.mockClear());

  it('returns null on 404 without retrying', async () => {
    const f = jest.fn().mockResolvedValue(res(404));
    expect(await fetchJson('u', { fetchImpl: f as any, sleep })).toBeNull();
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('retries 429 honouring Retry-After and then succeeds', async () => {
    const f = jest
      .fn()
      .mockResolvedValueOnce(res(429, {}, { 'retry-after': '2' }))
      .mockResolvedValueOnce(res(200, { ok: 1 }));
    expect(await fetchJson('u', { fetchImpl: f as any, sleep })).toEqual({ ok: 1 });
    expect(sleep).toHaveBeenCalledWith(2000);
  });
  it('retries 5xx and network errors with backoff then throws after the limit', async () => {
    const f = jest.fn().mockRejectedValueOnce(new Error('ECONNRESET')).mockResolvedValue(res(503));
    await expect(fetchJson('u', { fetchImpl: f as any, sleep, retries: 2, baseDelayMs: 100 })).rejects.toThrow();
    expect(f).toHaveBeenCalledTimes(3);
    expect(sleep.mock.calls.map((c) => c[0])).toEqual([100, 200]);
  });
  it('does not retry other 4xx', async () => {
    const f = jest.fn().mockResolvedValue(res(401));
    await expect(fetchJson('u', { fetchImpl: f as any, sleep })).rejects.toThrow(/401/);
    expect(f).toHaveBeenCalledTimes(1);
  });
});

describe('RateLimiter', () => {
  it('spaces calls by 1/rate seconds', async () => {
    let t = 0;
    const waits: number[] = [];
    const rl = new RateLimiter(
      10,
      () => t,
      async (ms) => {
        waits.push(ms);
        t += ms;
      },
    );
    await rl.wait();
    await rl.wait();
    await rl.wait();
    expect(waits).toEqual([100, 100]);
  });
});
