import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  MOVIE_CATALOG_READER,
  MOVIE_METADATA,
  MovieCatalogReaderPort,
  MovieMetadataPort,
} from '@/modules/movie/domain';
import { REVIEW_REPOSITORY, ReviewPostDetails, ReviewRepositoryPort } from '../../domain';

@Injectable()
export class GetReviewDetailUseCase {
  constructor(
    @Inject(REVIEW_REPOSITORY) private readonly reviews: ReviewRepositoryPort,
    @Inject(MOVIE_CATALOG_READER) private readonly catalog: MovieCatalogReaderPort,
    @Inject(MOVIE_METADATA) private readonly metadata: MovieMetadataPort,
  ) {}

  /** A published post with what we and TMDB know about its movie. */
  async execute(slug: string) {
    const post = await this.reviews.findPublishedBySlug(slug);
    if (!post) throw new NotFoundException('Review not found');
    return { post, movieData: await this.movieOf(post) };
  }

  private async movieOf({ movieSlug, tmdbId }: ReviewPostDetails) {
    // By exact slug: a slug made of digits must never be read as a TMDB id.
    const id = movieSlug ? await this.catalog.findIdBySlug(movieSlug) : null;
    const [ours, theirs] = await Promise.all([
      id ? this.catalog.findById(id) : null,
      tmdbId ? this.metadata.getMovieDetails(String(tmdbId)) : null,
    ]);
    if (!theirs) return ours && { ...ours.getProps(), source: 'local' };
    return { ...ours?.getProps(), ...theirs.getProps(), tmdbRating: theirs.rating, source: ours ? 'hybrid' : 'tmdb' };
  }
}
