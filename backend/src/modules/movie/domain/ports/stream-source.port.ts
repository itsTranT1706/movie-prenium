import { StreamSource } from '../entities/stream-source.entity';

/** Where the episodes of an ordinary movie are played from. Empty when the provider has none or does not answer. */
export interface StreamSourcePort {
  bySlug(slug: string): Promise<StreamSource[]>;
  byTmdbId(tmdbId: string): Promise<StreamSource[]>;
}

export const STREAM_SOURCE = Symbol('STREAM_SOURCE');
