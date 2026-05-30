import { BaseEntity } from '@/shared/domain';

export interface WatchlistMovieProps {
  id: string;
  watchlistId: string;
  movieId: string;
  note?: string | null;
  addedAt: Date;
  movie?: {
    id: string;
    title: string;
    posterUrl: string | null;
    backdropUrl: string | null;
    mediaType: string;
    releaseDate?: Date | null;
  };
}

export interface WatchlistProps {
  userId: string;
  name: string;
  description?: string | null;
  isPublic: boolean;
  coverImage?: string | null;
  createdAt: Date;
  updatedAt: Date;
  movies?: WatchlistMovieProps[];
}

export class Watchlist extends BaseEntity<string> {
  private props: WatchlistProps;

  private constructor(id: string, props: WatchlistProps) {
    super(id);
    this.props = props;
  }

  get userId(): string {
    return this.props.userId;
  }

  get name(): string {
    return this.props.name;
  }

  get description(): string | null {
    return this.props.description ?? null;
  }

  get isPublic(): boolean {
    return this.props.isPublic;
  }

  get coverImage(): string | null {
    return this.props.coverImage ?? null;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  get movies(): WatchlistMovieProps[] {
    return this.props.movies ?? [];
  }

  public static create(id: string, props: WatchlistProps): Watchlist {
    return new Watchlist(id, props);
  }
}
