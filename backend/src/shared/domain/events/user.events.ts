export class UserTierUpdatedEvent {
  constructor(
    public readonly userId: string,
    public readonly newTier: string,
  ) {}
}
