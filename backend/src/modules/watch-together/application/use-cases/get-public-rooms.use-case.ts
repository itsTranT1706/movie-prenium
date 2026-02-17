import { Injectable, Inject } from '@nestjs/common';
import { IRoomRepository, ROOM_REPOSITORY } from '../../domain/ports/room.repository.port';
import { Room } from '../../domain/entities/room.entity';

@Injectable()
export class GetPublicRoomsUseCase {
    constructor(
        @Inject(ROOM_REPOSITORY)
        private readonly roomRepository: IRoomRepository,
    ) { }

    async execute(limit: number = 20): Promise<Room[]> {
        return this.roomRepository.findPublicRooms(limit, 0);
    }
}
