import { Injectable, Inject } from '@nestjs/common';
import {
  IRoomRepository,
  ROOM_REPOSITORY,
} from '../../domain/ports/room.repository.port';
import { Room } from '../../domain/entities/room.entity';

@Injectable()
export class GetMyRoomsUseCase {
  constructor(
    @Inject(ROOM_REPOSITORY)
    private readonly roomRepository: IRoomRepository,
  ) {}

  async execute(userId: string, limit: number = 20): Promise<Room[]> {
    return this.roomRepository.findRoomsByOwner(userId, limit, 0);
  }
}
