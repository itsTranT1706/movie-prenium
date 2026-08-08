import { Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { Movie } from '../../domain';
import { KKPhimMovieProvider } from '../../infrastructure/adapters';
import { MovieSaveQueue } from '../../infrastructure/services/movie-save-queue.service';

export interface FilterMoviesDto {
  search?: string;
  genres?: string[];
  countries?: string[];
  yearFrom?: number;
  yearTo?: number;
  languages?: string[];
  type?: string; // phim-bo, phim-le, hoat-hinh, tv-shows
  page?: number;
  limit?: number;
}

@Injectable()
export class FilterMoviesUseCase {
  constructor(
    private readonly kkphimProvider: KKPhimMovieProvider,
    private readonly saveQueue: MovieSaveQueue,
  ) {}

  async execute(
    filters: FilterMoviesDto,
  ): Promise<
    Result<{ movies: Movie[]; total: number; page: number; totalPages: number }>
  > {
    try {
      const page = filters.page || 1;
      const limit = filters.limit || 18;

      let movies: Movie[] = [];
      let apiTotalPages = 1; // Track total pages from API

      // Map language filter to KKPhim sort_lang parameter
      const sortLang = this.mapLanguageToSortLang(filters.languages);

      // Get year for API (use yearFrom if specified, otherwise undefined)
      const year = filters.yearFrom;

      // Log filter parameters for debugging
      console.log('Filter parameters:', {
        search: filters.search,
        genres: filters.genres,
        countries: filters.countries,
        yearFrom: filters.yearFrom,
        yearTo: filters.yearTo,
        sortLang,
        page,
        limit,
      });

      // Priority 1: Use advanced search if we have search query
      if (filters.search && filters.search.trim()) {
        const result = await this.kkphimProvider.advancedSearchWithPagination({
          keyword: filters.search,
          page,
          limit,
          sortField: 'modified.time',
          sortType: 'desc',
          sortLang,
          category: filters.genres?.join(',') || undefined,
          country: filters.countries?.join(',') || undefined,
          year,
        });
        movies = result.movies;

        // Preserve type context if specified
        if (filters.type) {
          if (
            filters.type === 'phim-bo' ||
            filters.type === 'tv-shows' ||
            filters.type === 'hoat-hinh'
          ) {
            movies = movies.filter((m) => m.mediaType === 'tv');
          } else if (filters.type === 'phim-le') {
            movies = movies.filter((m) => m.mediaType === 'movie');
          }
        }

        apiTotalPages = result.totalPages || 1;
        console.log(
          `Advanced search returned ${movies.length} movies, ${apiTotalPages} total pages`,
        );
      }
      // Priority 2: Type filter (supports multiple categories and countries natively)
      else if (filters.type) {
        const result = await this.kkphimProvider.getMoviesByTypeAdvanced(
          filters.type,
          page,
          {
            sortField: 'modified.time',
            sortType: 'desc',
            sortLang,
            category: filters.genres?.join(',') || undefined,
            country: filters.countries?.join(',') || undefined,
            year,
            limit,
          },
        );
        movies = result.movies;
        apiTotalPages = result.totalPages || 1;
        console.log(
          `Type filter (${filters.type}) returned ${movies.length} movies, ${apiTotalPages} total pages`,
        );
      }
      // Priority 3: Genre filter (no type specified)
      else if (filters.genres && filters.genres.length >= 1) {
        const result = await this.kkphimProvider.getMoviesByGenre(
          filters.genres[0],
          page,
          {
            sortField: 'modified.time',
            sortType: 'desc',
            sortLang,
            category:
              filters.genres.length > 1
                ? filters.genres.slice(1).join(',')
                : undefined,
            country: filters.countries?.join(',') || undefined,
            year,
            limit,
          },
        );
        movies = result.movies;
        apiTotalPages = result.totalPages || 1;
        console.log(
          `Genre filter (${filters.genres.join(', ')}) returned ${movies.length} movies, ${apiTotalPages} total pages`,
        );
      }
      // Priority 4: Country filter (no type, no genre specified)
      else if (filters.countries && filters.countries.length >= 1) {
        const result = await this.kkphimProvider.getMoviesByCountry(
          filters.countries[0],
          page,
          {
            sortField: 'modified.time',
            sortType: 'desc',
            sortLang,
            country:
              filters.countries.length > 1
                ? filters.countries.slice(1).join(',')
                : undefined,
            year,
            limit,
          },
        );
        movies = result.movies;
        apiTotalPages = result.totalPages || 1;
        console.log(
          `Country filter (${filters.countries.join(', ')}) returned ${movies.length} movies, ${apiTotalPages} total pages`,
        );
      }
      // Priority 5: Language or Year filter only (use advanced search with empty keyword)
      else if (sortLang || year) {
        const result = await this.kkphimProvider.advancedSearchWithPagination({
          keyword: '', // Empty keyword for pure filtering
          page,
          limit,
          sortField: 'modified.time',
          sortType: 'desc',
          sortLang,
          year,
        });
        movies = result.movies;
        apiTotalPages = result.totalPages || 1;
        console.log(
          `Language/Year filter (lang: ${sortLang}, year: ${year}) returned ${movies.length} movies, ${apiTotalPages} total pages`,
        );
      }
      // Default: Get popular movies
      else {
        const result =
          await this.kkphimProvider.getPopularMoviesWithPagination(page);
        movies = result.movies;
        apiTotalPages = result.totalPages;
        console.log(
          `Popular movies returned ${movies.length} movies, ${apiTotalPages} total pages`,
        );
      }

      // Apply MINIMAL client-side filters only for criteria not supported by API
      let filteredMovies = movies;
      const initialCount = movies.length;

      // Filter by year range if only yearFrom is specified
      if (year && !filters.yearTo) {
        filteredMovies = filteredMovies.filter((movie) => {
          if (!movie.releaseDate) return true;
          return movie.releaseDate.getFullYear() >= year;
        });
      }

      // Only filter by year range if yearTo is specified AND different from yearFrom
      if (filters.yearTo && filters.yearTo !== filters.yearFrom) {
        filteredMovies = filteredMovies.filter((movie) => {
          if (!movie.releaseDate) return true; // Keep movies without release date
          const movieYear = movie.releaseDate.getFullYear();
          const fromYear = filters.yearFrom || 1900;
          const toYear = filters.yearTo!;
          return movieYear >= fromYear && movieYear <= toYear;
        });
      }

      if (filteredMovies.length !== initialCount) {
        console.log(
          `Local filters applied: ${initialCount} → ${filteredMovies.length} movies`,
        );
      }

      console.log(`Final result: ${filteredMovies.length} movies`);

      // Calculate pagination - use API total pages, not filtered count
      // This ensures pagination works correctly even with client-side filters
      const total = filteredMovies.length;
      const totalPages = apiTotalPages; // Use API total pages instead of calculating from filtered results

      console.log(
        `Pagination: page ${page}/${totalPages}, showing ${total} movies`,
      );

      // Push to save queue — non-blocking, debounced, batched
      this.saveQueue.pushMany(movies);

      return Result.ok({
        movies: filteredMovies,
        total: filteredMovies.length,
        page,
        totalPages,
      });
    } catch (error) {
      console.error('Filter movies error:', error);
      return Result.fail(error as Error);
    }
  }

  /**
   * Map frontend language filter to KKPhim sort_lang parameter
   */
  private mapLanguageToSortLang(languages?: string[]): string | undefined {
    if (!languages || languages.length === 0) return undefined;

    const result: string[] = [];
    for (const lang of languages) {
      const lower = lang.toLowerCase();
      if (lower === 'vietsub' && !result.includes('vietsub')) {
        result.push('vietsub');
      } else if (
        (lower === 'thuyet-minh' || lower === 'thuyết minh') &&
        !result.includes('thuyet-minh')
      ) {
        result.push('thuyet-minh');
      } else if (
        (lower === 'long-tieng' || lower === 'lồng tiếng') &&
        !result.includes('long-tieng')
      ) {
        result.push('long-tieng');
      }
    }

    return result.length > 0 ? result.join(',') : undefined;
  }

  private normalizeString(str: string): string {
    return str
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D');
  }
}
