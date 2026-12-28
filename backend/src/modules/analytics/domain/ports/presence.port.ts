import type { OnlineReport } from '../entities/online-report.entity';
import type { ClientPlatform } from '../rules/client-platform';

/** Who is using the site now. */
export interface PresencePort {
  /** Never throws: presence must not break the request that triggered it. */
  touch(userId: string, platform: ClientPlatform, watching: boolean): Promise<void>;
  getOnline(): Promise<OnlineReport>;
}

export const PRESENCE = Symbol('PRESENCE');
