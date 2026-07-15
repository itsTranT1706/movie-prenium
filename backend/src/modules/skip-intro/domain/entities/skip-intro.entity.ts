import { BaseEntity } from '@/shared/domain';

export type SkipIntroStatusType = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface SkipIntroProps {
  movieId: string;
  episodeNumber: number | null;
  introStart: number;
  introEnd: number;
  status: SkipIntroStatusType;
  contributorId: string | null;
  voteCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export class SkipIntro extends BaseEntity<string> {
  private props: SkipIntroProps;

  private constructor(id: string, props: SkipIntroProps) {
    super(id);
    this.props = props;
  }

  get movieId(): string {
    return this.props.movieId;
  }
  get episodeNumber(): number | null {
    return this.props.episodeNumber;
  }
  get introStart(): number {
    return this.props.introStart;
  }
  get introEnd(): number {
    return this.props.introEnd;
  }
  get status(): SkipIntroStatusType {
    return this.props.status;
  }
  get contributorId(): string | null {
    return this.props.contributorId;
  }
  get voteCount(): number {
    return this.props.voteCount;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  public static create(id: string, props: SkipIntroProps): SkipIntro {
    return new SkipIntro(id, props);
  }
}
