import { BaseEntity } from '@/shared/domain';

export type AvailabilityStatus = 'PENDING' | 'NOTIFIED' | 'DISMISSED';

export interface FavoriteProps {
  userId: string;
  movieId: string;
  createdAt: Date;
  notifyOnNewEpisode?: boolean;
  notifyWhenAvailable?: boolean;
  availabilityStatus?: AvailabilityStatus;
}

export class Favorite extends BaseEntity<string> {
  private props: FavoriteProps;

  private constructor(id: string, props: FavoriteProps) {
    super(id);
    this.props = props;
  }

  get userId(): string {
    return this.props.userId;
  }

  get movieId(): string {
    return this.props.movieId;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get notifyOnNewEpisode(): boolean {
    return this.props.notifyOnNewEpisode ?? false;
  }

  get notifyWhenAvailable(): boolean {
    return this.props.notifyWhenAvailable ?? false;
  }

  get availabilityStatus(): AvailabilityStatus {
    return this.props.availabilityStatus ?? 'PENDING';
  }

  public static create(id: string, props: FavoriteProps): Favorite {
    return new Favorite(id, props);
  }
}

