export const USER_TIER_UPDATED = 'user.tier.updated';

export class UserTierUpdatedEvent {
  constructor(
    public readonly userId: string,
    public readonly newTier: string,
  ) {}
}
