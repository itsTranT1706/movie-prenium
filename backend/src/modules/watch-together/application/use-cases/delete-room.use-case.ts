import {
  Injectable,
  Inject,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  IRoomRepository,
  ROOM_REPOSITORY,
} from '../../domain/ports/room.repository.port';

@Injectable()
export class DeleteRoomUseCase {
  constructor(
    @Inject(ROOM_REPOSITORY)
    private readonly roomRepository: IRoomRepository,
  ) {}

  async execute(roomId: string, userId: string): Promise<void> {
    const room = await this.roomRepository.findById(roomId);

    if (!room) {
      throw new NotFoundException('Phòng không tồn tại');
    }

    if (room.ownerId !== userId) {
      throw new ForbiddenException('Chỉ chủ phòng mới có quyền giải tán phòng');
    }

    await this.roomRepository.delete(roomId);
  }
}
