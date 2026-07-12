import { Injectable, Logger } from '@nestjs/common';
import { Movie, MOVIE_REPOSITORY, MovieRepositoryPort } from '../../domain';
import { Inject } from '@nestjs/common';

@Injectable()
export class MovieSaveQueue {
  private readonly logger = new Logger(MovieSaveQueue.name);
  private pending = new Map<string, Movie>();
  private timer: NodeJS.Timeout | null = null;
  private processing = false;
  private readonly FLUSH_INTERVAL = 4_000; // 4s debounce
  private readonly MAX_BATCH = 50;

  constructor(
    @Inject(MOVIE_REPOSITORY)
    private readonly movieRepository: MovieRepositoryPort,
  ) {}

  push(movie: Movie): void {
    const key = movie.slug || movie.externalId || movie.id;
    this.pending.set(key, movie);
    this.scheduleFlush();
  }

  pushMany(movies: Movie[]): void {
    for (const movie of movies) {
      const key = movie.slug || movie.externalId || movie.id;
      this.pending.set(key, movie);
    }
    this.scheduleFlush();
    if (this.pending.size >= this.MAX_BATCH) {
      this.flushNow();
    }
  }

  private scheduleFlush(): void {
    if (this.timer || this.processing) return;
    this.timer = setTimeout(() => this.flush(), this.FLUSH_INTERVAL);
  }

  private flushNow(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.flush();
  }

  private async flush(): Promise<void> {
    if (this.processing || this.pending.size === 0) return;
    this.processing = true;
    this.timer = null;

    const batch = Array.from(this.pending.values());
    this.pending.clear();

    try {
      const count = batch.length;
      await this.movieRepository.saveBatch(batch);
      this.logger.debug(`Queue flushed: saved ${count} movies`);
    } catch (err) {
      this.logger.error(`Batch save failed: ${err.message}`);
    } finally {
      this.processing = false;
      if (this.pending.size > 0) {
        this.scheduleFlush();
      }
    }
  }
}
