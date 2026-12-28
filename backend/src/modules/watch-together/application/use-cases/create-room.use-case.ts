import { Inject, Injectable } from '@nestjs/common';
import { toStoredImagePath, withoutTmdbLink } from '@/shared/utils/image-path';
import { Room, ROOM_REPOSITORY, RoomRepositoryPort } from '../../domain';
import { CreateRoomDto } from '../dto/room.dto';
import { RoomAccessService } from '../services/room-access.service';

const stored = (url?: string) => toStoredImagePath(withoutTmdbLink(url)) ?? null;

@Injectable()
export class CreateRoomUseCase {
  constructor(
    @Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepositoryPort,
    private readonly access: RoomAccessService,
  ) {}

  async execute(ownerId: string, { password, posterUrl, backdropUrl, ...dto }: CreateRoomDto): Promise<Room> {
    return this.rooms.create({
      ...dto,
      ownerId,
      posterUrl: stored(posterUrl),
      backdropUrl: stored(backdropUrl),
      passwordHash: password && (await this.access.hash(password)),
    });
  }
}
