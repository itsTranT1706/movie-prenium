import { Inject, Injectable } from '@nestjs/common';
import { OnlineReport, PRESENCE, PresencePort } from '../../domain';

@Injectable()
export class GetOnlineAccountsUseCase {
  constructor(@Inject(PRESENCE) private readonly presence: PresencePort) {}

  execute(): Promise<OnlineReport> {
    return this.presence.getOnline();
  }
}
