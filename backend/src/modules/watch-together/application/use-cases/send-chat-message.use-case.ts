import { Injectable, Inject, ForbiddenException } from '@nestjs/common';
import { ChatMessageDto } from '../dto/chat-message.dto';
import { IRoomRepository, ROOM_REPOSITORY } from '../../domain/ports/room.repository.port';
import { IRoomSyncService, ROOM_SYNC_SERVICE } from '../../domain/ports/room-sync.service.port';
import { MessageType } from '@prisma/client';

@Injectable()
export class SendChatMessageUseCase {
    constructor(
        @Inject(ROOM_REPOSITORY)
        private readonly roomRepository: IRoomRepository,
        @Inject(ROOM_SYNC_SERVICE)
        private readonly roomSyncService: IRoomSyncService,
    ) { }

    async execute(userId: string, roomId: string, dto: ChatMessageDto): Promise<void> {
        const participant = await this.roomRepository.findParticipantByUserAndRoom(userId, roomId);
        if (!participant) {
            throw new ForbiddenException('Not a participant');
        }

        const message = await this.roomRepository.createMessage({
            roomId,
            userId,
            content: dto.content,
            type: dto.type || MessageType.TEXT,
        });

        await this.roomSyncService.broadcastChatMessage(roomId, message);
    }
}
