import { BaseEntity } from '@/shared/domain';

export class UserEvent extends BaseEntity<string> {
  constructor(
    id: string,
    public readonly userId: string,
    public readonly movieId: string,
    public readonly eventType: string,
    public readonly weight: number,
    public readonly createdAt: Date,
    public readonly metadata?: Record<string, any> | null,
  ) {
    super(id);
  }
}
