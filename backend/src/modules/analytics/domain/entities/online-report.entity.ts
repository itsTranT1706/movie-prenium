import type { ClientPlatform } from '../rules/client-platform';

/** An account counts as online for this long after its last request. */
export const ONLINE_WINDOW_MS = 5 * 60_000;

export interface OnlineReport {
  online: number;
  watching: number;
  /** Accounts by the device they used last. */
  platforms: { platform: ClientPlatform; count: number }[];
  windowMinutes: number;
}
