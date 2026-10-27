export interface ViewIncrement {
  movieId: string;
  count: number;
}

/** Adds page views to the stored movie view counters. Unknown movie ids are ignored. */
export interface ViewCounterPort {
  addViews(entries: ViewIncrement[]): Promise<void>;
}

export const VIEW_COUNTER = Symbol('VIEW_COUNTER');
