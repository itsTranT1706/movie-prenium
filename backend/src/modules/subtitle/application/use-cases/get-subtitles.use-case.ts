import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { Subtitle, SUBTITLE_REPOSITORY, SubtitleRepositoryPort } from '../../domain';

@Injectable()
export class GetSubtitlesUseCase {
  constructor(
    @Inject(SUBTITLE_REPOSITORY) private readonly subtitles: SubtitleRepositoryPort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
  ) {}

  /** Without an episode those of a film or of the first episode. */
  async execute(movieId: string, episodeNumber?: number): Promise<Subtitle[]> {
    const movie = await this.movies.find(movieId);
    return movie ? this.subtitles.findByEpisode(movie.id, episodeNumber || null) : [];
  }

  async ofEveryEpisode(movieId: string): Promise<Subtitle[]> {
    const movie = await this.movies.find(movieId);
    return movie ? this.subtitles.findByMovie(movie.id) : [];
  }
}
