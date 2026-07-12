import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { SearchMoviesUseCase } from './search-movies.use-case';
import {
  ACTOR_REPOSITORY,
  IActorRepository,
  PRODUCTION_COMPANY_REPOSITORY,
  IProductionCompanyRepository,
} from '../../domain';

export interface UnifiedSearchInput {
  query: string;
}

export interface UnifiedSearchResult {
  productionCompanies: any[];
  movies: any[];
  actors: any[];
  totals?: {
    movies: number;
    actors: number;
    productionCompanies: number;
  };
}

@Injectable()
export class UnifiedSearchUseCase {
  constructor(
    private readonly searchMoviesUseCase: SearchMoviesUseCase,
    @Inject(ACTOR_REPOSITORY)
    private readonly actorRepository: IActorRepository,
    @Inject(PRODUCTION_COMPANY_REPOSITORY)
    private readonly productionCompanyRepository: IProductionCompanyRepository,
  ) {}

  async execute(
    input: UnifiedSearchInput,
  ): Promise<Result<UnifiedSearchResult>> {
    try {
      if (!input.query) {
        return Result.ok({ productionCompanies: [], movies: [], actors: [] });
      }

      // Parallel fetch
      const [
        moviesResult,
        actors,
        productionCompanies,
        actorsCount,
        companiesCount,
      ] = await Promise.all([
        this.searchMoviesUseCase.execute({ query: input.query, page: 1 }),
        this.actorRepository.search(input.query, 4),
        this.productionCompanyRepository.search(input.query, 4),
        this.actorRepository.count(input.query),
        this.productionCompanyRepository.count(input.query),
      ]);

      const movies = moviesResult.isSuccess
        ? moviesResult.value.items.slice(0, 4)
        : [];
      const moviesCount = moviesResult.isSuccess ? moviesResult.value.total : 0;

      return Result.ok({
        productionCompanies,
        movies,
        actors,
        totals: {
          movies: moviesCount,
          actors: actorsCount,
          productionCompanies: companiesCount,
        },
      });
    } catch (error) {
      return Result.fail(error as Error);
    }
  }
}
