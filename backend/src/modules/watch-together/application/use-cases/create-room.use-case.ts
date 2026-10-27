import { Injectable, Inject } from '@nestjs/common';
import { CreateRoomDto } from '../dto/create-room.dto';
import { Room, RoomVisibility } from '../../domain/entities/room.entity';
import {
  IRoomRepository,
  ROOM_REPOSITORY,
} from '../../domain/ports/room.repository.port';
import {
  PASSWORD_SERVICE,
  PasswordServicePort,
} from '@/shared/ports/password.port';
import { toStoredImagePath, withoutTmdbLink } from '@/shared/infrastructure/cdn/cdn.util';

@Injectable()
export class CreateRoomUseCase {
  constructor(
    @Inject(ROOM_REPOSITORY)
    private readonly roomRepository: IRoomRepository,
    @Inject(PASSWORD_SERVICE)
    private readonly passwordService: PasswordServicePort,
  ) {}

  async execute(dto: CreateRoomDto): Promise<Room> {
    // TODO: Validate movie exists via MovieService (omitted for now)

    const hashedPassword = dto.password
      ? await this.passwordService.hash(dto.password)
      : undefined;

    return this.roomRepository.create({
      ownerId: dto.ownerId,
      movieId: dto.movieId,
      currentEpisode: dto.currentEpisode,
      serverIndex: dto.serverIndex,
      title: dto.title,
      posterUrl: toStoredImagePath(withoutTmdbLink(dto.posterUrl)),
      backdropUrl: toStoredImagePath(withoutTmdbLink(dto.backdropUrl)),
      visibility: dto.visibility as RoomVisibility,
      password: hashedPassword,
      maxParticipants: dto.maxParticipants,
    });
  }
}
