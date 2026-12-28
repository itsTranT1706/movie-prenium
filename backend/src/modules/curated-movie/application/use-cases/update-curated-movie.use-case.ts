import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { toDate } from '@/shared/dto/movie-fields.dto';
import { dropTmdbImageFields, imageForStorage } from '@/shared/utils/image-path';
import { CURATED_MOVIE_REPOSITORY, CuratedMovie, CuratedMovieRepositoryPort } from '../../domain';
import { UpdateCuratedMovieDto } from '../dto/curated-movie.dto';

const IMAGES = ['posterUrl', 'backdropUrl', 'logoUrl', 'backdrops', 'posters'] as const;

/** Changes the entry, and through it the movie it points at. */
@Injectable()
export class UpdateCuratedMovieUseCase {
  constructor(@Inject(CURATED_MOVIE_REPOSITORY) private readonly entries: CuratedMovieRepositoryPort) {}

  async execute(id: string, dto: UpdateCuratedMovieDto): Promise<CuratedMovie> {
    const { order, isActive, ageRating, category, externalId, ...fields } = dto;
    const entry = await this.entries.findById(id);
    if (!entry) throw new NotFoundException('Movie not found in curated list');
    if (entry.movieId) {
      const changes = dropTmdbImageFields(
        {
          ...fields,
          logoUrl: imageForStorage('logo', fields.logoUrl, fields),
          releaseDate: toDate(fields.releaseDate),
        },
        IMAGES,
      );
      if (Object.values(changes).some((value) => value !== undefined)) {
        await this.entries.updateMovie(entry.movieId, changes);
      }
    }
    return this.entries.update(id, { order, isActive, ageRating, category, externalId });
  }
}
