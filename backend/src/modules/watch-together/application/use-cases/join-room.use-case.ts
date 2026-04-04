import {
  Injectable,
  Inject,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { JoinRoomDto } from '../dto/join-room.dto';
import { Room } from '../../domain/entities/room.entity';
import { Participant } from '../../domain/entities/participant.entity';
import {
  IRoomRepository,
  ROOM_REPOSITORY,
} from '../../domain/ports/room.repository.port';
import {
  IAgoraTokenService,
  AGORA_TOKEN_SERVICE,
  AgoraRole,
} from '../../domain/ports/agora-token.service.port';
import {
  SyncState,
  RoomStatus,
  RoomVisibility,
} from '../../domain/entities/room.entity';
import { ParticipantRole } from '@prisma/client';
import {
  PASSWORD_SERVICE,
  PasswordServicePort,
} from '../../../../modules/auth/domain/ports/password.service.port';

export interface JoinRoomResponse {
  room: Room;
  participant: Participant;
  agoraToken: string;
  agoraUid: number;
  syncState: SyncState;
  messages: any[]; // Include previous messages here
}

@Injectable()
export class JoinRoomUseCase {
  constructor(
    @Inject(ROOM_REPOSITORY)
    private readonly roomRepository: IRoomRepository,
    @Inject(AGORA_TOKEN_SERVICE)
    private readonly agoraTokenService: IAgoraTokenService,
    @Inject(PASSWORD_SERVICE)
    private readonly passwordService: PasswordServicePort,
  ) {}

  async execute(
    userId: string,
    dto: JoinRoomDto,
    socketId: string,
  ): Promise<JoinRoomResponse> {
    const room = await this.roomRepository.findById(dto.roomId);
    if (!room) {
      throw new NotFoundException('Room not found');
    }

    if (room.status === RoomStatus.ENDED) {
      throw new ForbiddenException('Room has ended');
    }

    // Check capacity
    if (room.currentParticipants >= room.maxParticipants) {
      throw new ForbiddenException('Room is full');
    }

    // Owner always bypasses password
    if (room.ownerId !== userId) {
      if (room.visibility === RoomVisibility.PRIVATE && room.password) {
        if (!dto.password) {
          throw new UnauthorizedException('Password is required for this room');
        }

        const isValidPassword = await this.passwordService.compare(
          dto.password,
          room.password,
        );
        if (!isValidPassword) {
          throw new UnauthorizedException('Invalid password');
        }
      }
    }

    // Generate unique Agora UID (simple timestamp based or random)
    const agoraUid = Math.floor(Math.random() * 1000000) + 1;

    // Determine role (simplified: if owner joins, become owner/moderator)
    const role =
      room.ownerId === userId ? ParticipantRole.OWNER : ParticipantRole.VIEWER;

    // Add or update participant (repository handles upsert)
    const participant = await this.roomRepository.addParticipant({
      userId,
      roomId: room.id,
      role,
      socketId,
      agoraUid,
    });

    // Generate Token
    const agoraToken = await this.agoraTokenService.generateRtcToken(
      room.agoraChannelName,
      agoraUid,
      AgoraRole.PUBLISHER, // Everyone can publish for now
    );

    // Refetch room to get updated participant list
    const updatedRoom = await this.roomRepository.findById(room.id);

    if (!updatedRoom) {
      throw new NotFoundException('Room not found after join');
    }

    // Get recent chat messages (limit 50)
    const messages = await this.roomRepository.findMessagesByRoomId(room.id, 50);

    return {
      room: updatedRoom,
      participant,
      agoraToken,
      agoraUid,
      syncState: updatedRoom.syncState,
      messages: messages.reverse(), // Send chronological order
    };
  }
}
