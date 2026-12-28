const SWEEP_ABOVE = 5000;

/** At most `max` events per key in any `windowMs`. Lives in this process only. */
export class SlidingWindowLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
  ) {}

  allow(key: string, now = Date.now()): boolean {
    this.sweep(now);
    const recent = this.recent(key, now);
    const allowed = recent.length < this.max;
    if (allowed) recent.push(now);
    this.hits.set(key, recent);
    return allowed;
  }

  /** Milliseconds until the next event would be allowed; 0 when one is allowed now. */
  retryAfterMs(key: string, now = Date.now()): number {
    const recent = this.recent(key, now);
    return recent.length < this.max ? 0 : recent[recent.length - this.max] + this.windowMs - now;
  }

  delete(key: string): void {
    this.hits.delete(key);
  }

  private recent(key: string, now: number): number[] {
    return (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
  }

  /** Keys nobody deletes would pile up for ever: drop the idle ones once there are many. */
  private sweep(now: number): void {
    if (this.hits.size <= SWEEP_ABOVE) return;
    for (const [key, times] of this.hits) {
      if (now - times[times.length - 1] >= this.windowMs) this.hits.delete(key);
    }
  }
}
