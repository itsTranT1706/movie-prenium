export interface RateRule {
  limit: number;
  windowSec: number;
}

/** Counters shared by every server process. Never absent: when the store is away, each process counts by itself. */
export interface RateLimiterPort {
  /** Takes one from the allowance of [subject]. Returns 0 when allowed, else the seconds to wait. */
  consume(name: string, subject: string, rule: RateRule): Promise<number>;
  /** Whether [subject] has used up its allowance, without taking from it. Returns the seconds to wait, or 0. */
  blockedFor(name: string, subject: string, rule: RateRule): Promise<number>;
  /** Gives [subject] its full allowance back, e.g. after the right password. */
  reset(name: string, subject: string, rule: RateRule): Promise<void>;
}

export const RATE_LIMITER = Symbol('RATE_LIMITER');
