import { StreamSource } from '../entities/stream-source.entity';

/**
 * Streaming Provider Port - Abstraction for streaming sources
 *
 * TODAY: KKPhim
 */
export interface StreamingProviderPort {
  readonly providerName: string;

  /**
   * Get stream sources by TMDB ID
   */
  getStreamSources(
    tmdbId: string,
    mediaType: 'movie' | 'tv',
  ): Promise<StreamSource[] | null>;

  /**
   * Get stream sources by Slug (Optional)
   */
  getStreamSourcesBySlug?(slug: string): Promise<StreamSource[] | null>;

  /**
   * Fallback: Search by original title (Optional)
   */
  searchByTitle?(originalName: string): Promise<StreamSource[] | null>;
}
