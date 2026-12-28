import { Inject, Injectable } from '@nestjs/common';
import { ROOM_REPOSITORY, RoomMessage, RoomRepositoryPort } from '../../domain';

@Injectable()
export class SendChatMessageUseCase {
  constructor(@Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepositoryPort) {}

  execute(roomId: string, userId: string, text: string): Promise<RoomMessage> {
    return this.rooms.addMessage(roomId, userId, text);
  }
}
