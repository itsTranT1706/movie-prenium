import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { MOVIE_SAVED, MovieSavedEvent } from '@/shared/domain/events/movie.events';
import { ProcessMovieForCollectionUseCase } from '../../application';

@Injectable()
export class CollectionListener {
  constructor(private readonly file: ProcessMovieForCollectionUseCase) {}

  /** A movie that was already filed keeps its place, so a refresh of the catalog costs nothing here. */
  @OnEvent(MOVIE_SAVED, { async: true })
  onMovieSaved({ movieId, isNew }: MovieSavedEvent): Promise<void> | undefined {
    return isNew ? this.file.execute(movieId) : undefined;
  }
}
