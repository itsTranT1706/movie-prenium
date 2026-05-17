import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import { StreamingProviderPort, StreamSource, Episode } from '../../domain';
import { KKPhimUtils } from './kkphim.utils';

/**
 * KKPhim Streaming Adapter
 *
 * Implements StreamingProviderPort for KKPhim API (phimapi.com)
 * Uses TMDB ID lookup from config.
 */
@Injectable()
export class KKPhimStreamingAdapter implements StreamingProviderPort {
  readonly providerName = 'kkphim';
  private readonly logger = new Logger(KKPhimStreamingAdapter.name);
  private readonly baseUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.baseUrl = this.configService.get<string>('kkphim.baseUrl') || '';
  }

  /**
   * Get stream sources by TMDB ID
   * @param tmdbId - TMDB movie/series ID
   * @param mediaType - 'movie' for phim lẻ, 'tv' for phim bộ/hoạt hình/TV shows
   */
  async getStreamSources(
    tmdbId: string,
    mediaType: 'movie' | 'tv',
  ): Promise<StreamSource[] | null> {
    try {
      const url = `${this.baseUrl}/tmdb/${mediaType}/${tmdbId}`;
      this.logger.debug(`Fetching from KKPhim (TMDB): ${url}`);

      const response = await this.httpService.axiosRef.get(url);

      if (!response.data?.status || !response.data?.episodes) {
        this.logger.debug(`No episodes found for TMDB ${tmdbId}`);
        return null;
      }

      const { movie, episodes } = response.data;
      return this.mapToStreamSources(episodes, movie?.quality || 'HD');
    } catch (error) {
      this.logger.warn(
        `KKPhim lookup failed for TMDB ${tmdbId}: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Get stream sources by Slug
   * @param slug - KKPhim movie slug
   */
  async getStreamSourcesBySlug(slug: string): Promise<StreamSource[] | null> {
    try {
      const url = `${this.baseUrl}/phim/${slug}`;
      this.logger.debug(`Fetching from KKPhim (Slug): ${url}`);

      const response = await this.httpService.axiosRef.get(url);

      if (!response.data?.status || !response.data?.episodes) {
        this.logger.debug(`No episodes found for slug ${slug}`);
        return null;
      }

      const { movie, episodes } = response.data;
      return this.mapToStreamSources(episodes, movie?.quality || 'HD');
    } catch (error) {
      this.logger.warn(
        `KKPhim lookup failed for slug ${slug}: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Get movie details including trailer by TMDB ID
   */
  async getMovieDetailsByTmdbId(
    tmdbId: string,
    mediaType: 'movie' | 'tv',
  ): Promise<{
    movie: any;
    sources: StreamSource[];
    trailerUrl?: string;
  } | null> {
    try {
      const url = `${this.baseUrl}/tmdb/${mediaType}/${tmdbId}`;
      this.logger.debug(`Fetching movie details from KKPhim: ${url}`);

      const response = await this.httpService.axiosRef.get(url);

      if (!response.data?.status || !response.data?.movie) {
        this.logger.debug(`Movie not found for TMDB ${tmdbId}`);
        return null;
      }

      const { movie, episodes } = response.data;
      const sources = episodes
        ? this.mapToStreamSources(episodes, movie?.quality || 'HD')
        : [];

      return {
        movie,
        sources,
        trailerUrl: movie?.trailer_url || undefined,
      };
    } catch (error) {
      this.logger.warn(
        `KKPhim movie details lookup failed for TMDB ${tmdbId}: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Map KKPhim API response to StreamSource array
   */
  private mapToStreamSources(episodes: any[], quality: string): StreamSource[] {
    return episodes.map((server) => {
      const mappedEpisodes = server.server_data.map((ep: any, index: number) =>
        Episode.create(uuidv4(), {
          episodeNumber: KKPhimUtils.parseEpisodeNumber(ep.name, index),
          title: ep.name,
          slug: ep.slug,
          streamUrl: ep.link_m3u8 || '',
          embedUrl: ep.link_embed || '',
        }),
      );

      return StreamSource.create({
        provider: 'kkphim',
        serverName: server.server_name,
        quality,
        language: KKPhimUtils.parseLanguage(server.server_name),
        episodes: mappedEpisodes,
      });
    });
  }
}
