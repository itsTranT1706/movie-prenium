import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ROOM_CLOSED, ROOM_REPOSITORY, RoomClosed, RoomRepositoryPort } from '../../domain';
import { GetRoomUseCase } from './get-room.use-case';

/** Only the owner may. The gateway hears of it and tells the people in the room. */
@Injectable()
export class CloseRoomUseCase {
  constructor(
    @Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepositoryPort,
    private readonly getRoom: GetRoomUseCase,
    private readonly events: EventEmitter2,
  ) {}

  async execute(id: string, userId: string): Promise<void> {
    const room = await this.getRoom.execute({ id });
    if (room.ownerId !== userId) throw new ForbiddenException('Chỉ chủ phòng mới có quyền giải tán phòng');
    if (await this.rooms.delete(id)) this.events.emit(ROOM_CLOSED, { roomId: id } satisfies RoomClosed);
  }
}
