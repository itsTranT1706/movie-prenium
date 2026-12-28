export interface Viewer {
  userId: string;
  ip?: string;
}

/** One hand-out of a video, kept so that a leaked copy leads back to who received it. */
export interface PlaybackRecord extends Viewer {
  movieId: string;
  sourceId: string;
  kind: 'stream' | 'offline';
}

export interface RecordedPlayback {
  movieTitle: string;
  movieSlug: string | null;
  sourceId: string;
  kind: string;
  ip: string | null;
  createdAt: Date;
}

export interface WatermarkOwner {
  id: string;
  email: string | null;
  name: string | null;
  tier: string;
}
