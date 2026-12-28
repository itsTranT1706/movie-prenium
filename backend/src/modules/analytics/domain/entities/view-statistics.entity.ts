export const ANALYTICS_RANGES = [7, 30, 90] as const;
export type AnalyticsRange = (typeof ANALYTICS_RANGES)[number];

/** Times in epoch milliseconds, [to] not included. */
export interface Period {
  from: number;
  to: number;
}

export interface Totals {
  views: number;
  viewers: number;
  avgWatchedSeconds: number | null;
  /** Share of viewers who came back within a week, in percent. */
  returningRate: number | null;
}

export interface TopMovie {
  id: string;
  title: string;
  mediaType: string;
  views: number;
  hours: number;
  completion: number | null;
}
