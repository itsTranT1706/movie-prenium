import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { MOVIE_INGEST, MovieIngestPort } from '@/modules/movie/domain';
import { Result } from '@/shared/domain';
import { CURATED_MOVIE_REPOSITORY, CuratedMovie, CuratedMovieRepositoryPort } from '../../domain';

const fail = (message: string) => Result.fail<never>(new Error(message));

/** Fetches the movie from the source again, the same way the sync does. */
@Injectable()
export class RefreshCuratedMovieUseCase {
  constructor(
    @Inject(CURATED_MOVIE_REPOSITORY) private readonly entries: CuratedMovieRepositoryPort,
    @Inject(MOVIE_INGEST) private readonly source: MovieIngestPort,
  ) {}

  async execute(id: string): Promise<Result<CuratedMovie>> {
    const slug = (await this.get(id)).movie?.slug;
    if (!slug) return fail('Movie has no slug to fetch from source');
    if (!(await this.source.ingest(slug))) return fail(`Could not find movie "${slug}" on any provider`);
    return Result.ok(await this.get(id));
  }

  private async get(id: string): Promise<CuratedMovie> {
    const entry = await this.entries.findById(id);
    if (!entry) throw new NotFoundException('Movie not found in curated list');
    return entry;
  }
}
