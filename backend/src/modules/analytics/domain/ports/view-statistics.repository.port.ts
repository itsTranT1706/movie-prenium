import type { Period, TopMovie, Totals } from '../entities/view-statistics.entity';

export interface ViewStatisticsRepositoryPort {
  firstViewAt(): Promise<Date | null>;
  totals(period: Period): Promise<Totals>;
  /** By Vietnam day, YYYY-MM-DD. */
  viewsPerDay(period: Period): Promise<Map<string, number>>;
  /** By hour in Vietnam; hours without a view are missing. */
  viewsPerHour(period: Period): Promise<Map<number, number>>;
  topMovies(period: Period, limit: number): Promise<TopMovie[]>;
  /** Most watched first. A view of a movie with three genres counts once for each of them. */
  viewsPerGenre(period: Period): Promise<{ name: string; views: number }[]>;
  viewsPerPlatform(period: Period): Promise<{ platform: string; views: number }[]>;
}

export const VIEW_STATISTICS_REPOSITORY = Symbol('VIEW_STATISTICS_REPOSITORY');
