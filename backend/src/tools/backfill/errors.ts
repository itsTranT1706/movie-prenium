/**
 * Circuit breaker for a long run: remembers the last `size` results and trips once `maxErrors` of them failed.
 * An outage, a revoked API key or a dropped DB connection fails row after row; this stops the run before it
 * walks (and checkpoints past) the whole catalogue.
 */
export class ErrorWindow {
  private readonly results: boolean[] = [];
  constructor(
    private readonly size: number,
    private readonly maxErrors: number,
  ) {}

  /** @param ok true for a success, false for an error. Returns true when the breaker has tripped. */
  record(ok: boolean): boolean {
    this.results.push(ok);
    if (this.results.length > this.size) this.results.shift();
    return this.results.length === this.size && this.results.filter((r) => !r).length >= this.maxErrors;
  }
}
