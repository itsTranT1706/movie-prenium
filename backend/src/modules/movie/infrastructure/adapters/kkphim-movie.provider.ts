import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import {
  Movie,
  MovieProviderPort,
  Episode,
  StreamSource,
  MovieDetailResult,
} from '../../domain';
import { KKPhimUtils } from './kkphim.utils';
import { ImageService } from '@/modules/image/image.service';

/**
 * KKPhim response interfaces
 */
export interface KKPhimMovie {
  _id: string;
  name: string;
  slug: string;
  origin_name: string;
  type: string;
  poster_url: string;
  thumb_url: string;
  year: number;
  quality: string;
  lang: string;
  time: string;
  episode_current: string;
  content?: string;
  category: { id: string; name: string; slug: string }[];
  country: { id: string; name: string; slug: string }[];
  tmdb: {
    type: 'tv' | 'movie' | null;
    id: string | null;
    vote_average: number;
  };
  status?: string;
  modified: { time: string };
}

interface KKPhimListResponse {
  status: boolean;
  items: KKPhimMovie[];
  pagination?: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
  };
}

export interface KKPhimDetailResponse {
  status: boolean;
  movie: KKPhimMovie & {
    trailer_url?: string;
    actor?: string[];
    director?: string[];
  };
  episodes: any[];
}

interface KKPhimSearchResponse {
  status: string;
  data: {
    items: KKPhimMovie[];
    params: {
      pagination: {
        totalPages: number;
        currentPage: number;
        totalItems?: number;
      };
    };
    APP_DOMAIN_CDN_IMAGE?: string;
  };
}

interface KKPhimApiResponse {
  status: boolean | string;
  data?: {
    items: KKPhimMovie[];
    APP_DOMAIN_CDN_IMAGE?: string;
    params?: { pagination: { totalPages: number; currentPage: number } };
  };
  items?: KKPhimMovie[];
  APP_DOMAIN_CDN_IMAGE?: string;
}

/**
 * KKPhim Movie Provider
 *
 * Implements MovieProviderPort using KKPhim API (phimapi.com)
 * This is the MASTER LIST provider - all movies have streaming available.
 */
@Injectable()
export class KKPhimMovieProvider implements MovieProviderPort {
  private readonly logger = new Logger(KKPhimMovieProvider.name);
  private readonly baseUrl: string;
  private readonly cdnImageUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly imageService: ImageService,
  ) {
    this.baseUrl = this.configService.get<string>('kkphim.baseUrl') || '';
    this.cdnImageUrl =
      this.configService.get<string>('kkphim.cdnImageUrl') || '';
  }

  /**
   * Search movies by query
   * GET /v1/api/tim-kiem?keyword={query}&page={page}
   */
  async searchMovies(query: string, page = 1): Promise<Movie[]> {
    try {
      const url = `${this.baseUrl}/v1/api/tim-kiem?keyword=${encodeURIComponent(query)}&page=${page}`;
      this.logger.debug(`Searching: ${url}`);

      const response =
        await this.httpService.axiosRef.get<KKPhimSearchResponse>(url);

      if (response.data?.status !== 'success' || !response.data?.data?.items) {
        return [];
      }

      const cdnUrl =
        response.data.data.APP_DOMAIN_CDN_IMAGE || this.cdnImageUrl;
      return await Promise.all(response.data.data.items.map(async (movie) => this.mapToMovie(movie, undefined, cdnUrl)));
    } catch (error) {
      this.logger.error(`Search failed: ${error.message}`);
      return [];
    }
  }

  async searchMoviesWithCount(
    query: string,
    page = 1,
  ): Promise<{ items: Movie[]; total: number }> {
    try {
      const url = `${this.baseUrl}/v1/api/tim-kiem?keyword=${encodeURIComponent(query)}&page=${page}`;
      this.logger.debug(`Searching with count: ${url}`);

      const response =
        await this.httpService.axiosRef.get<KKPhimSearchResponse>(url);

      if (response.data?.status !== 'success' || !response.data?.data?.items) {
        return { items: [], total: 0 };
      }

      const cdnUrl =
        response.data.data.APP_DOMAIN_CDN_IMAGE || this.cdnImageUrl;
      const items = await Promise.all(response.data.data.items.map(async (movie) => this.mapToMovie(movie, undefined, cdnUrl)));

      const total =
        response.data.data.params?.pagination?.totalItems || items.length;

      return { items, total };
    } catch (error) {
      this.logger.error(`Search with count failed: ${error.message}`);
      return { items: [], total: 0 };
    }
  }

  /**
   * Get movie details by slug
   * GET /phim/{slug}
   */
  async getMovieDetails(slug: string): Promise<Movie | null> {
    try {
      const url = `${this.baseUrl}/phim/${slug}`;
      this.logger.debug(`Getting details: ${url}`);

      const response =
        await this.httpService.axiosRef.get<KKPhimDetailResponse>(url);

      if (!response.data?.status || !response.data?.movie) {
        return null;
      }

      // Detail endpoint returns full URLs already
      return await this.mapToMovie(
        response.data.movie,
        response.data.movie.trailer_url,
        this.cdnImageUrl,
      );
    } catch (error) {
      this.logger.error(`Get details failed: ${error.message}`);
      return null;
    }
  }

  /**
   * Raw KKPhim detail record for the sync cron: keeps the category/country slugs, the type, the actors and the directors
   * that the domain Movie entity drops. Image paths are made absolute here.
   */
  async getRawMovieDetail(
    slug: string,
  ): Promise<(KKPhimDetailResponse['movie'] & { poster_url: string; thumb_url: string }) | null> {
    try {
      const response = await this.httpService.axiosRef.get<KKPhimDetailResponse>(
        `${this.baseUrl}/phim/${slug}`,
        { timeout: 15000 },
      );
      const movie = response.data?.movie;
      if (!response.data?.status || !movie) return null;
      return {
        ...movie,
        poster_url: this.buildImageUrl(movie.poster_url, this.cdnImageUrl) ?? '',
        thumb_url: this.buildImageUrl(movie.thumb_url, this.cdnImageUrl) ?? '',
      };
    } catch (error) {
      this.logger.warn(`Get raw details failed for "${slug}": ${error.message}`);
      return null;
    }
  }

  /**
   * Get movie images from KKPhim images API
   * GET /v1/api/phim/{slug}/images
   * Returns TMDB images proxied through KKPhim
   */
  async getMovieImages(
    slug: string,
  ): Promise<{ backdrops: string[]; posters: string[] } | null> {
    try {
      const url = `${this.baseUrl}/v1/api/phim/${slug}/images`;
      this.logger.debug(`Getting images: ${url}`);

      const response = await this.httpService.axiosRef.get<{
        success: boolean;
        data: {
          image_sizes: {
            backdrop: { w780: string };
            poster: { w500: string };
          };
          images: Array<{
            type: 'backdrop' | 'poster';
            file_path: string;
          }>;
        };
      }>(url);

      if (!response.data?.success || !response.data?.data) {
        return null;
      }

      const { image_sizes, images } = response.data.data;
      if (!images || !Array.isArray(images)) {
        return { backdrops: [], posters: [] };
      }

      const backdropBase = image_sizes?.backdrop?.w780 || '';
      const posterBase = image_sizes?.poster?.w500 || '';

      const backdrops: string[] = [];
      const posters: string[] = [];

      for (const img of images) {
        if (img.type === 'backdrop' && backdropBase && img.file_path) {
          backdrops.push(`${backdropBase}${img.file_path}`);
        } else if (img.type === 'poster' && posterBase && img.file_path) {
          posters.push(`${posterBase}${img.file_path}`);
        }
      }

      return { backdrops, posters };
    } catch (error) {
      this.logger.warn(
        `Get images failed for slug "${slug}": ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Get movie details with episodes
   * GET /phim/{slug}
   * Returns both movie metadata and streaming sources with episodes
   */
  async getMovieWithEpisodes(slug: string): Promise<MovieDetailResult | null> {
    try {
      const url = `${this.baseUrl}/phim/${slug}`;
      this.logger.debug(`Getting movie with episodes: ${url}`);

      const response =
        await this.httpService.axiosRef.get<KKPhimDetailResponse>(url);

      if (!response.data?.status || !response.data?.movie) {
        return null;
      }

      const movie = await this.mapToMovie(
        response.data.movie,
        response.data.movie.trailer_url,
        this.cdnImageUrl,
      );

      const sources = this.mapEpisodesToSources(
        response.data.episodes,
        response.data.movie.quality || 'HD',
      );

      return { movie, sources };
    } catch (error) {
      this.logger.error(`Get movie with episodes failed: ${error.message}`);
      return null;
    }
  }

  /**
   * Map KKPhim episodes array to StreamSource array
   */
  private mapEpisodesToSources(
    episodes: any[],
    quality: string,
  ): StreamSource[] {
    if (!episodes || !Array.isArray(episodes)) return [];

    return episodes.map((server) => {
      const serverData = server.server_data || [];
      const mappedEpisodes = serverData.map((ep: any, index: number) =>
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
        serverName: server.server_name || 'Server',
        quality,
        language: KKPhimUtils.parseLanguage(server.server_name || ''),
        episodes: mappedEpisodes,
      });
    });
  }

  /**
   * Get popular/latest movies
   * GET /danh-sach/phim-moi-cap-nhat-v3?page={page}
   */
  async getPopularMovies(page = 1): Promise<Movie[]> {
    try {
      const url = `${this.baseUrl}/danh-sach/phim-moi-cap-nhat-v3?page=${page}`;
      this.logger.debug(`Getting popular: ${url}`);

      const response =
        await this.httpService.axiosRef.get<KKPhimListResponse>(url);

      if (!response.data?.status || !response.data?.items) {
        return [];
      }

      return await Promise.all(response.data.items.map(async (movie) => this.mapToMovie(movie, undefined, this.cdnImageUrl)));
    } catch (error) {
      this.logger.error(`Get popular failed: ${error.message}`);
      return [];
    }
  }

  /**
   * Get popular/latest movies with pagination metadata
   */
  async getPopularMoviesWithPagination(page = 1): Promise<{
    movies: Movie[];
    totalPages: number;
    currentPage: number;
    totalItems: number;
  }> {
    try {
      const url = `${this.baseUrl}/danh-sach/phim-moi-cap-nhat-v3?page=${page}`;
      this.logger.debug(`Getting popular with pagination: ${url}`);

      const response =
        await this.httpService.axiosRef.get<KKPhimListResponse>(url);

      if (!response.data?.status || !response.data?.items) {
        return { movies: [], totalPages: 1, currentPage: 1, totalItems: 0 };
      }

      const movies = await Promise.all(response.data.items.map(async (movie) => this.mapToMovie(movie, undefined, this.cdnImageUrl)));

      const totalPages = response.data.pagination?.totalPages || 1;
      const currentPage = response.data.pagination?.currentPage || page;
      const totalItems = response.data.pagination?.totalItems || movies.length;

      return { movies, totalPages, currentPage, totalItems };
    } catch (error) {
      this.logger.error(`Get popular with pagination failed: ${error.message}`);
      return { movies: [], totalPages: 1, currentPage: 1, totalItems: 0 };
    }
  }

  /**
   * Get top rated movies
   * KKPhim doesn't have a dedicated top-rated endpoint, use popular as fallback
   */
  async getTopRatedMovies(page = 1): Promise<Movie[]> {
    // KKPhim doesn't have a top-rated endpoint, fallback to popular
    return this.getPopularMovies(page);
  }

  /**
   * Get movies by genre with advanced filters
   * GET /v1/api/the-loai/{genre}?page={page}&sort_field={sort_field}&sort_type={sort_type}&sort_lang={sort_lang}&country={country}&year={year}&limit={limit}
   */
  async getMoviesByGenre(
    genre: string,
    page = 1,
    filters?: {
      sortField?: 'modified.time' | '_id' | 'year';
      sortType?: 'desc' | 'asc';
      sortLang?: string;
      category?: string;
      country?: string;
      year?: number;
      limit?: number;
    },
  ): Promise<{ movies: Movie[]; totalPages: number; currentPage: number }> {
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', (filters?.limit || 24).toString());

      if (filters?.sortField) params.append('sort_field', filters.sortField);
      if (filters?.sortType) params.append('sort_type', filters.sortType);
      if (filters?.sortLang) params.append('sort_lang', filters.sortLang);
      if (filters?.category) params.append('category', filters.category);
      if (filters?.country) params.append('country', filters.country);
      if (filters?.year) params.append('year', filters.year.toString());

      const queryString = params.toString().replace(/%2C/gi, ',');
      const url = `${this.baseUrl}/v1/api/the-loai/${encodeURIComponent(genre)}?${queryString}`;
      this.logger.debug(`Getting by genre: ${url}`);

      const response =
        await this.httpService.axiosRef.get<KKPhimApiResponse>(url);

      if (!response.data?.status || !response.data?.data?.items) {
        return { movies: [], totalPages: 1, currentPage: 1 };
      }

      const cdnUrl =
        response.data.data.APP_DOMAIN_CDN_IMAGE || this.cdnImageUrl;
      const movies = await Promise.all(response.data.data.items.map(async (movie: KKPhimMovie) => this.mapToMovie(movie, undefined, cdnUrl)));
      const totalPages = response.data.data.params?.pagination?.totalPages || 1;
      const currentPage =
        response.data.data.params?.pagination?.currentPage || 1;
      return { movies, totalPages, currentPage };
    } catch (error) {
      this.logger.error(`Get by genre failed: ${error.message}`);
      return { movies: [], totalPages: 1, currentPage: 1 };
    }
  }

  /**
   * Get movies by country with advanced filters
   * GET /v1/api/quoc-gia/{country}?page={page}&sort_field={sort_field}&sort_type={sort_type}&sort_lang={sort_lang}&category={category}&year={year}&limit={limit}
   */
  async getMoviesByCountry(
    country: string,
    page = 1,
    filters?: {
      sortField?: 'modified.time' | '_id' | 'year';
      sortType?: 'desc' | 'asc';
      sortLang?: string;
      category?: string;
      country?: string;
      year?: number;
      limit?: number;
    },
  ): Promise<{ movies: Movie[]; totalPages: number; currentPage: number }> {
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', (filters?.limit || 24).toString());

      if (filters?.sortField) params.append('sort_field', filters.sortField);
      if (filters?.sortType) params.append('sort_type', filters.sortType);
      if (filters?.sortLang) params.append('sort_lang', filters.sortLang);
      if (filters?.category) params.append('category', filters.category);
      if (filters?.country) params.append('country', filters.country);
      if (filters?.year) params.append('year', filters.year.toString());

      const queryString = params.toString().replace(/%2C/gi, ',');
      const url = `${this.baseUrl}/v1/api/quoc-gia/${encodeURIComponent(country)}?${queryString}`;
      this.logger.debug(`Getting by country: ${url}`);

      const response =
        await this.httpService.axiosRef.get<KKPhimApiResponse>(url);

      if (!response.data?.status || !response.data?.data?.items) {
        return { movies: [], totalPages: 1, currentPage: 1 };
      }

      const cdnUrl =
        response.data.data.APP_DOMAIN_CDN_IMAGE || this.cdnImageUrl;
      const movies = await Promise.all(response.data.data.items.map(async (movie: KKPhimMovie) => this.mapToMovie(movie, undefined, cdnUrl)));
      const totalPages = response.data.data.params?.pagination?.totalPages || 1;
      const currentPage =
        response.data.data.params?.pagination?.currentPage || 1;
      return { movies, totalPages, currentPage };
    } catch (error) {
      this.logger.error(`Get by country failed: ${error.message}`);
      return { movies: [], totalPages: 1, currentPage: 1 };
    }
  }

  /**
   * Advanced search with multiple filters (returns pagination data)
   * GET /v1/api/tim-kiem?keyword={keyword}&page={page}&sort_field={sort_field}&sort_type={sort_type}&sort_lang={sort_lang}&category={category}&country={country}&year={year}&limit={limit}
   */
  async advancedSearchWithPagination(filters: {
    keyword?: string;
    page?: number;
    sortField?: 'modified.time' | '_id' | 'year';
    sortType?: 'desc' | 'asc';
    sortLang?: string;
    category?: string;
    country?: string;
    year?: number;
    limit?: number;
  }): Promise<{ movies: Movie[]; totalPages: number; currentPage: number }> {
    try {
      const params = new URLSearchParams();

      if (filters.keyword) params.append('keyword', filters.keyword);
      params.append('page', (filters.page || 1).toString());
      params.append('limit', (filters.limit || 24).toString());

      if (filters.sortField) params.append('sort_field', filters.sortField);
      if (filters.sortType) params.append('sort_type', filters.sortType);
      if (filters.sortLang) params.append('sort_lang', filters.sortLang);
      if (filters.category) params.append('category', filters.category);
      if (filters.country) params.append('country', filters.country);
      if (filters.year) params.append('year', filters.year.toString());

      const queryString = params.toString().replace(/%2C/gi, ',');
      const url = `${this.baseUrl}/v1/api/tim-kiem?${queryString}`;
      this.logger.debug(`Advanced search with pagination: ${url}`);

      const response =
        await this.httpService.axiosRef.get<KKPhimSearchResponse>(url);

      if (response.data?.status !== 'success' || !response.data?.data?.items) {
        return { movies: [], totalPages: 1, currentPage: 1 };
      }

      const cdnUrl =
        response.data.data.APP_DOMAIN_CDN_IMAGE || this.cdnImageUrl;
      const movies = await Promise.all(response.data.data.items.map(async (movie) => this.mapToMovie(movie, undefined, cdnUrl)));
      const totalPages = response.data.data.params?.pagination?.totalPages || 1;
      const currentPage =
        response.data.data.params?.pagination?.currentPage || 1;

      this.logger.debug(
        `Search returned ${movies.length} movies, page ${currentPage}/${totalPages}`,
      );

      return { movies, totalPages, currentPage };
    } catch (error) {
      this.logger.error(
        `Advanced search with pagination failed: ${error.message}`,
      );
      return { movies: [], totalPages: 1, currentPage: 1 };
    }
  }

  /**
   * Advanced search with multiple filters
   * GET /v1/api/tim-kiem?keyword={keyword}&page={page}&sort_field={sort_field}&sort_type={sort_type}&sort_lang={sort_lang}&category={category}&country={country}&year={year}&limit={limit}
   */
  async advancedSearch(filters: {
    keyword?: string;
    page?: number;
    sortField?: 'modified.time' | '_id' | 'year';
    sortType?: 'desc' | 'asc';
    sortLang?: string;
    category?: string;
    country?: string;
    year?: number;
    limit?: number;
  }): Promise<Movie[]> {
    try {
      const params = new URLSearchParams();

      if (filters.keyword) params.append('keyword', filters.keyword);
      params.append('page', (filters.page || 1).toString());
      params.append('limit', (filters.limit || 24).toString());

      if (filters.sortField) params.append('sort_field', filters.sortField);
      if (filters.sortType) params.append('sort_type', filters.sortType);
      if (filters.sortLang) params.append('sort_lang', filters.sortLang);
      if (filters.category) params.append('category', filters.category);
      if (filters.country) params.append('country', filters.country);
      if (filters.year) params.append('year', filters.year.toString());

      const queryString = params.toString().replace(/%2C/gi, ',');
      const url = `${this.baseUrl}/v1/api/tim-kiem?${queryString}`;
      this.logger.debug(`Advanced search: ${url}`);

      const response =
        await this.httpService.axiosRef.get<KKPhimSearchResponse>(url);

      if (response.data?.status !== 'success' || !response.data?.data?.items) {
        return [];
      }

      const cdnUrl =
        response.data.data.APP_DOMAIN_CDN_IMAGE || this.cdnImageUrl;
      return await Promise.all(response.data.data.items.map(async (movie) => this.mapToMovie(movie, undefined, cdnUrl)));
    } catch (error) {
      this.logger.error(`Advanced search failed: ${error.message}`);
      return [];
    }
  }

  /**
   * Get movies by type with advanced filters
   * GET /v1/api/danh-sach/{type}?page={page}&sort_field={sort_field}&sort_type={sort_type}&sort_lang={sort_lang}&category={category}&country={country}&year={year}&limit={limit}
   */
  async getMoviesByTypeAdvanced(
    type: string,
    page = 1,
    filters?: {
      sortField?: 'modified.time' | '_id' | 'year';
      sortType?: 'desc' | 'asc';
      sortLang?: string;
      category?: string;
      country?: string;
      year?: number;
      limit?: number;
    },
  ): Promise<{ movies: Movie[]; totalPages: number; currentPage: number }> {
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', (filters?.limit || 24).toString());

      if (filters?.sortField) params.append('sort_field', filters.sortField);
      if (filters?.sortType) params.append('sort_type', filters.sortType);
      if (filters?.sortLang) params.append('sort_lang', filters.sortLang);
      if (filters?.category) params.append('category', filters.category);
      if (filters?.country) params.append('country', filters.country);
      if (filters?.year) params.append('year', filters.year.toString());

      const queryString = params.toString().replace(/%2C/gi, ',');
      const url = `${this.baseUrl}/v1/api/danh-sach/${type}?${queryString}`;
      this.logger.debug(`Getting by type (advanced): ${url}`);

      const response =
        await this.httpService.axiosRef.get<KKPhimApiResponse>(url);

      if (!response.data?.status || !response.data?.data?.items) {
        return { movies: [], totalPages: 1, currentPage: 1 };
      }

      const cdnUrl =
        response.data.data.APP_DOMAIN_CDN_IMAGE || this.cdnImageUrl;
      const movies = await Promise.all(response.data.data.items.map(async (movie: KKPhimMovie) => this.mapToMovie(movie, undefined, cdnUrl)));
      const totalPages = response.data.data.params?.pagination?.totalPages || 1;
      const currentPage =
        response.data.data.params?.pagination?.currentPage || 1;
      return { movies, totalPages, currentPage };
    } catch (error) {
      this.logger.error(`Get by type (advanced) failed: ${error.message}`);
      return { movies: [], totalPages: 1, currentPage: 1 };
    }
  }

  /**
   * Get trending movies (using latest updates sorted by modified time)
   */
  async getTrendingMovies(
    timeWindow: 'day' | 'week' = 'week',
  ): Promise<Movie[]> {
    // KKPhim doesn't have trending endpoint, use latest as fallback
    return this.getPopularMovies(1);
  }

  /**
   * Get upcoming movies
   * KKPhim doesn't have upcoming endpoint
   */
  async getUpcomingMovies(page = 1): Promise<Movie[]> {
    this.logger.debug('KKPhim does not have upcoming movies endpoint');
    return [];
  }

  /**
   * Get movies by type (phim-bo, phim-le, hoat-hinh, tv-shows)
   */
  async getMoviesByType(
    type: string,
    page = 1,
  ): Promise<{ movies: Movie[]; totalPages: number; currentPage: number }> {
    try {
      const url = `${this.baseUrl}/v1/api/danh-sach/${type}?page=${page}&limit=24`;
      this.logger.debug(`Getting by type: ${url}`);

      const response =
        await this.httpService.axiosRef.get<KKPhimApiResponse>(url);

      if (!response.data?.status || !response.data?.data?.items) {
        return { movies: [], totalPages: 1, currentPage: 1 };
      }

      const cdnUrl =
        response.data.data.APP_DOMAIN_CDN_IMAGE || this.cdnImageUrl;
      const movies = await Promise.all(response.data.data.items.map(async (movie: KKPhimMovie) => this.mapToMovie(movie, undefined, cdnUrl)));
      const totalPages = response.data.data.params?.pagination?.totalPages || 1;
      const currentPage =
        response.data.data.params?.pagination?.currentPage || 1;

      return { movies, totalPages, currentPage };
    } catch (error) {
      this.logger.error(`Get by type failed: ${error.message}`);
      return { movies: [], totalPages: 1, currentPage: 1 };
    }
  }

  /**
   * Get cinema movies (phim chiếu rạp)
   * GET /v1/api/danh-sach/phim-chieu-rap?page={page}&limit={limit}
   */
  async getCinemaMovies(page = 1, limit = 24): Promise<Movie[]> {
    try {
      const url = `${this.baseUrl}/v1/api/danh-sach/phim-chieu-rap?page=${page}&limit=${limit}`;
      this.logger.debug(`Getting cinema movies: ${url}`);

      const response =
        await this.httpService.axiosRef.get<KKPhimApiResponse>(url);

      if (!response.data?.status || !response.data?.data?.items) {
        return [];
      }

      const cdnUrl =
        response.data.data.APP_DOMAIN_CDN_IMAGE || this.cdnImageUrl;
            return await Promise.all(response.data.data.items.map(async (movie: KKPhimMovie) => this.mapToMovie(movie, undefined, cdnUrl)));
    } catch (error)
 {
      this.logger.error(`Get cinema movies failed: ${error.message}`);
      return [];
    }
  }

  /**
   * Get movie details by TMDB ID
   * GET /tmdb/{mediaType}/{tmdbId}
   */
  async getMovieDetailsByTmdbId(
    tmdbId: string,
    mediaType: 'movie' | 'tv',
  ): Promise<Movie | null> {
    try {
      const url = `${this.baseUrl}/tmdb/${mediaType}/${tmdbId}`;
      this.logger.debug(`Getting details by TMDB ID: ${url}`);

      const response = await this.httpService.axiosRef.get<any>(url);

      if (!response.data?.status || !response.data?.movie) {
        return null;
      }

      return await this.mapToMovie(
        response.data.movie,
        response.data.movie.trailer_url,
        this.cdnImageUrl,
      );
    } catch (error) {
      this.logger.error(`Get details by TMDB ID failed: ${error.message}`);
      return null;
    }
  }

  /**
   * Map KKPhim movie to domain Movie entity
   */
  private async mapToMovie(
    kkphimMovie: KKPhimMovie & { actor?: string[]; director?: string[] },
    trailerUrl?: string,
    cdnUrl?: string,
  ): Promise<Movie> {
    const now = new Date();
    const imageCdn = cdnUrl || this.cdnImageUrl;

    // Determine mediaType from KKPhim type or tmdb.type
    let mediaType: 'movie' | 'tv' = 'movie';
    if (kkphimMovie.tmdb?.type) {
      mediaType = kkphimMovie.tmdb.type;
    } else if (['series', 'hoathinh', 'tvshows'].includes(kkphimMovie.type)) {
      mediaType = 'tv';
    }

    // Extract genres from category array
    const genres = kkphimMovie.category?.map((cat) => cat.name) || [];

    // Extract countries
    const country = kkphimMovie.country?.map((c) => c.name) || [];

    const posterUrl = (await this.imageService.normalizeStoredUrl(
      this.buildImageUrl(kkphimMovie.poster_url, imageCdn)
    )) || undefined;
    const backdropUrl = (await this.imageService.normalizeStoredUrl(
      this.buildImageUrl(kkphimMovie.thumb_url, imageCdn)
    )) || undefined;

    return Movie.create(uuidv4(), {
      externalId: kkphimMovie.tmdb?.id
        ? String(kkphimMovie.tmdb.id)
        : undefined,
      slug: kkphimMovie.slug,
      title: kkphimMovie.name,
      originalTitle: kkphimMovie.origin_name,
      mediaType,
      description: kkphimMovie.content || undefined,
      posterUrl,
      backdropUrl,
      trailerUrl,
      releaseDate: kkphimMovie.year
        ? new Date(kkphimMovie.year, 0, 1)
        : undefined,
      duration: this.parseDuration(kkphimMovie.time),
      rating: kkphimMovie.tmdb?.vote_average || undefined,
      genres,
      cast: kkphimMovie.actor,
      director: kkphimMovie.director,
      country,
      quality: kkphimMovie.quality || (kkphimMovie as any).movie?.quality || '',
      lang: kkphimMovie.lang || (kkphimMovie as any).movie?.lang || '',
      episodeCurrent:
        kkphimMovie.episode_current ||
        (kkphimMovie as any).movie?.episode_current ||
        '',
      provider: 'kkphim',
      status: kkphimMovie.status
        ? kkphimMovie.status === 'completed' ||
          kkphimMovie.status === 'complete'
          ? 'complete'
          : 'ongoing'
        : /hoàn\s*tất|hoan\s*tat|full/i.test(
              kkphimMovie.episode_current ||
                (kkphimMovie as any).movie?.episode_current ||
                '',
            )
          ? 'complete'
          : 'ongoing',
      streamUrl: undefined, // Will be fetched separately via streaming adapter
      createdAt: now,
      updatedAt: kkphimMovie.modified?.time
        ? new Date(kkphimMovie.modified.time)
        : now,
    });
  }

  /**
   * Build full image URL from path
   * If path already starts with http/https, return as is
   * Otherwise prepend CDN URL
   */
  private buildImageUrl(
    path: string | undefined,
    cdnUrl: string,
  ): string | undefined {
    if (!path) return undefined;

    let fullUrl = '';
    if (path.startsWith('http://') || path.startsWith('https://')) {
      fullUrl = path;
    } else {
      // Remove leading slash if present
      const cleanPath = path.startsWith('/') ? path.substring(1) : path;
      fullUrl = `${cdnUrl}/${cleanPath}`;
    }

    return fullUrl;
  }

  /**
   * Parse duration from string like "60 phút/tập" or "120 phút"
   */
  private parseDuration(timeStr?: string): number | undefined {
    if (!timeStr) return undefined;
    const match = timeStr.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : undefined;
  }
}
