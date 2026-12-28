import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { Result } from '@/shared/domain';
import { SkipIntroTimes } from '../../domain';
import { SubmitSkipIntroDto } from '../dto/skip-intro.dto';

/** Checks what was sent and finds the movie it is about. */
@Injectable()
export class SkipIntroTimesService {
  constructor(@Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort) {}

  async read({ movieId, episodeNumber, introStart, introEnd }: SubmitSkipIntroDto): Promise<Result<SkipIntroTimes>> {
    if (introStart >= introEnd) return Result.fail(new Error('introStart phải nhỏ hơn introEnd'));
    const movie = await this.movies.find(movieId);
    if (!movie) return Result.fail(new Error('Không tìm thấy phim'));
    return Result.ok({ movieId: movie.id, episodeNumber: episodeNumber ?? null, introStart, introEnd });
  }
}
