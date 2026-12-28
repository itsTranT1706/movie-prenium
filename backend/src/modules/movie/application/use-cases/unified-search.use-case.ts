import { Inject, Injectable } from '@nestjs/common';
import {
  ACTOR_REPOSITORY,
  IActorRepository,
  IProductionCompanyRepository,
  MOVIE_CATALOG_READER,
  MovieCatalogReaderPort,
  PRODUCTION_COMPANY_REPOSITORY,
} from '../../domain';

const SHOWN = 4;

/** The first few movies, actors and companies for one text, with how many there are of each. */
@Injectable()
export class UnifiedSearchUseCase {
  constructor(
    @Inject(MOVIE_CATALOG_READER) private readonly catalog: MovieCatalogReaderPort,
    @Inject(ACTOR_REPOSITORY) private readonly actors: IActorRepository,
    @Inject(PRODUCTION_COMPANY_REPOSITORY) private readonly companies: IProductionCompanyRepository,
  ) {}

  async execute(query: string) {
    const [movies, actors, actorCount, productionCompanies, companyCount] = await Promise.all([
      this.catalog.list({ text: query, page: 1, limit: SHOWN }),
      this.actors.search(query, SHOWN),
      this.actors.count(query),
      this.companies.search(query, SHOWN),
      this.companies.count(query),
    ]);
    return {
      movies: movies.items,
      actors,
      productionCompanies,
      totals: { movies: movies.total, actors: actorCount, productionCompanies: companyCount },
    };
  }
}
