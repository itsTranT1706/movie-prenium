import { Inject, Injectable, Logger } from '@nestjs/common';
import { ServiceUnavailableError } from '@/shared/domain';
import {
  Movie,
  MOVIE_CATALOG_READER,
  MOVIE_VECTORS,
  MovieCatalogReaderPort,
  MovieVectorsPort,
  TEXT_EMBEDDER,
  TextEmbedderPort,
} from '../../domain';
import { cleanSearchQuery } from '../services/search-query.guard';

export interface Match {
  movie: Movie;
  similarity: number;
}

/** Search by meaning. The answer is always a list of catalog movies: nothing the model returns is shown or acted on. */
@Injectable()
export class SemanticSearchUseCase {
  private readonly logger = new Logger(SemanticSearchUseCase.name);

  constructor(
    @Inject(TEXT_EMBEDDER) private readonly embedder: TextEmbedderPort,
    @Inject(MOVIE_VECTORS) private readonly vectors: MovieVectorsPort,
    @Inject(MOVIE_CATALOG_READER) private readonly catalog: MovieCatalogReaderPort,
  ) {}

  async byDescription(text: string, limit: number): Promise<Match[]> {
    const query = cleanSearchQuery(text);
    return this.orUnavailable(async () =>
      this.toMatches(await this.vectors.search(await this.embedder.embedText(query), limit), true),
    );
  }

  async similarTo(movieId: string, limit: number): Promise<Match[]> {
    return this.orUnavailable(async () => {
      const vector = await this.vectors.getVector(movieId);
      if (!vector) return [];
      const found = await this.vectors.search(vector, limit + 1);
      return this.toMatches(found.filter((f) => f.id !== movieId).slice(0, limit), false);
    });
  }

  private async toMatches(found: { id: string; score: number }[], includeExclusive: boolean): Promise<Match[]> {
    if (!found.length) return [];
    const scoreOf = new Map(found.map((f) => [f.id, f.score]));
    const movies = await this.catalog.findByIds([...scoreOf.keys()], { includeExclusive });
    return movies.map((movie) => ({ movie, similarity: scoreOf.get(movie.id) ?? 0 }));
  }

  /** What went wrong at a provider is for our log; the person searching learns only that it did. */
  private async orUnavailable<T>(search: () => Promise<T>): Promise<T> {
    if (!this.vectors.available) this.logger.warn('Vector store is not ready: nothing can be found');
    try {
      return await search();
    } catch (error) {
      this.logger.error('Semantic search failed', (error as Error).stack);
      throw new ServiceUnavailableError(
        'SEARCH_UNAVAILABLE',
        'Tìm kiếm thông minh đang tạm gián đoạn, hãy thử lại sau',
      );
    }
  }
}
