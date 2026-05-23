import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import {
  IRoomRepository,
  ROOM_REPOSITORY,
} from '../../domain/ports/room.repository.port';
import { Room } from '../../domain/entities/room.entity';

@Injectable()
export class GetRoomByCodeUseCase {
  constructor(
    @Inject(ROOM_REPOSITORY)
    private readonly roomRepository: IRoomRepository,
  ) {}

  async execute(publicCode: string): Promise<Room> {
    const room = await this.roomRepository.findByPublicCode(publicCode);
    if (!room) {
      throw new NotFoundException('Room not found');
    }
    return room;
  }
}
