import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ProcessMovieForCollectionUseCase } from '../../application/use-cases/process-movie-for-collection.use-case';
import { MovieSavedEvent } from '@/shared/domain/events/movie.events';

@Injectable()
export class CollectionListener {
  private readonly logger = new Logger(CollectionListener.name);

  constructor(
    private readonly processMovieForCollectionUseCase: ProcessMovieForCollectionUseCase,
  ) {}

  @OnEvent('movie.saved', { async: true })
  async handleMovieSaved(payload: MovieSavedEvent) {
    if (payload.mediaType === 'tv') {
      try {
        this.logger.debug(`Processing collection for movie ${payload.movieId}`);
        await this.processMovieForCollectionUseCase.execute(payload.movieId);
      } catch (e) {
        this.logger.error(
          `Failed to process collection for movie ${payload.movieId}: ${e.message}`,
        );
      }
    }
  }
}
