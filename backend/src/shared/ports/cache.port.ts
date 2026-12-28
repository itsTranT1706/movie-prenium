export interface CachePort {
  /** The stored value of [key], else the result of [load], stored for [ttlSec]. A cache that fails is an empty cache. */
  remember<T>(key: string, ttlSec: number, load: () => Promise<T>): Promise<T>;
}

export const CACHE = Symbol('CACHE');
