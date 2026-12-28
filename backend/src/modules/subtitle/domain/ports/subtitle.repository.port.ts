import type { NewSubtitle, Subtitle } from '../entities/subtitle.entity';

export interface SubtitleRepositoryPort {
  findById(id: string): Promise<Subtitle | null>;
  /** By language. Without an episode those of a film. */
  findByEpisode(movieId: string, episodeNumber: number | null): Promise<Subtitle[]>;
  /** The languages a movie has subtitles in, each once. */
  findLanguages(movieId: string): Promise<string[]>;
  create(subtitle: NewSubtitle): Promise<Subtitle>;
  delete(id: string): Promise<void>;
  /** Marks a movie that has two languages. Returns its slug. */
  setBilingual(movieId: string, isBilingual: boolean): Promise<string | null>;
}

export const SUBTITLE_REPOSITORY = Symbol('SUBTITLE_REPOSITORY');
