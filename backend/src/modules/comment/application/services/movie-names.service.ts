import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';

/** Comments used to be stored under whatever the page called its movie, so they are looked up by every name of it. */
@Injectable()
export class MovieNamesService {
  constructor(@Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort) {}

  async of(name: string): Promise<string[]> {
    const movie = await this.movies.find(name);
    return [...new Set([name, movie?.id, movie?.slug, movie?.externalId].filter((n): n is string => !!n))];
  }
}
