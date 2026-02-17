import { Injectable, Inject } from '@nestjs/common';
import { CreateRoomDto } from '../dto/create-room.dto';
import { Room, RoomVisibility } from '../../domain/entities/room.entity';
import { IRoomRepository, ROOM_REPOSITORY } from '../../domain/ports/room.repository.port';

@Injectable()
export class CreateRoomUseCase {
  constructor(
    @Inject(ROOM_REPOSITORY)
    private readonly roomRepository: IRoomRepository,
  ) { }

  async execute(dto: CreateRoomDto): Promise<Room> {
    // TODO: Validate movie exists via MovieService (omitted for now)

    return this.roomRepository.create({
      ownerId: dto.ownerId,
      movieId: dto.movieId,
      title: dto.title,
      visibility: dto.visibility as RoomVisibility,
      password: dto.password,
      maxParticipants: dto.maxParticipants,
    });
  }
}
