import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { COLLECTION_REPOSITORY, CollectionRepositoryPort, CollectionWithMovies } from '../../domain';

@Injectable()
export class GetCollectionUseCase {
  constructor(
    @Inject(COLLECTION_REPOSITORY) private readonly collections: CollectionRepositoryPort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
  ) {}

  bySlug(slug: string): Promise<CollectionWithMovies | null> {
    return this.collections.findBySlug(slug);
  }

  async byMovie(name: string): Promise<CollectionWithMovies | null> {
    const movie = await this.movies.find(name);
    return movie && this.collections.findByMovie(movie.id);
  }
}
