import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service';
import { IRoomRepository } from '../../domain/ports/room.repository.port';
import {
  Room,
  CreateRoomData,
  SyncState,
  RoomVisibility,
  RoomStatus,
} from '../../domain/entities/room.entity';
import {
  Participant,
  CreateParticipantData,
} from '../../domain/entities/participant.entity';
import {
  RoomMessage,
  CreateMessageData,
} from '../../domain/entities/room-message.entity';
import { ParticipantRole, Prisma } from '@prisma/client';

@Injectable()
export class PrismaRoomRepository implements IRoomRepository {
  constructor(private prisma: PrismaService) {}

  async create(data: CreateRoomData): Promise<Room> {
    const now = Date.now();
    const room = await this.prisma.watchTogetherRoom.create({
      data: {
        ownerId: data.ownerId,
        movieId: data.movieId,
        currentEpisode: data.currentEpisode || 1,
        serverIndex: data.serverIndex || 0,
        title: data.title,
        visibility: data.visibility as any, // Cast to any to satisfy Prisma type
        password: data.password,
        maxParticipants: data.maxParticipants,
        status: RoomStatus.WAITING as any, // Default status
        agoraChannelName: `room_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`, // Simple unique name generation
        // Initialize timeline state
        syncState: 'paused',
        videoTime: 0,
        serverTime: BigInt(Math.floor(now)), // Ensure integer
        playbackRate: 1.0,
      },
    });
    return this.mapToDomain(room);
  }

  async findById(id: string): Promise<Room | null> {
    const room = await this.prisma.watchTogetherRoom.findUnique({
      where: { id },
      include: {
        participants: {
          include: {
            user: { select: { name: true, avatar: true } },
          },
        },
      },
    });

    if (!room) return null;

    // Fetch movie data by externalId (basic info only, sources are fetched by frontend)
    const movie = await this.prisma.movie.findFirst({
      where: { externalId: room.movieId },
    });

    const domainRoom = this.mapToDomain(room);

    if (movie) {
      // Only include basic movie info, frontend will fetch full details with sources
      (domainRoom as any).movie = {
        id: movie.id,
        externalId: movie.externalId,
        title: movie.title,
        posterUrl: movie.posterUrl || undefined,
        backdropUrl: movie.backdropUrl || undefined,
      };
    }

    return domainRoom;
  }

  async findPublicRooms(limit: number, offset: number): Promise<Room[]> {
    const rooms = await this.prisma.watchTogetherRoom.findMany({
      where: {
        visibility: RoomVisibility.PUBLIC as any,
        status: { not: RoomStatus.ENDED as any },
      },
      take: limit,
      skip: offset,
      orderBy: { createdAt: 'desc' },
      include: {
        owner: { select: { name: true, avatar: true } },
      },
    });

    // Manually fetch movie details for these rooms since there's no direct relation in schema yet,
    // OR if there is a relation (I saw Movie model), we can use `include` if the relation exists.
    // Checking schema.prisma again... WatchTogetherRoom has `movieId` but NO `@relation` to `Movie`.
    // So we must manual fetch.

    // Start of change: include movie data
    // Assuming room.movieId is the TMDB ID (externalId)
    // We should map against externalId in the Movie table.

    const movieIds = [...new Set(rooms.map((r) => r.movieId))];
    const movies = await this.prisma.movie.findMany({
      where: { externalId: { in: movieIds } },
      select: {
        id: true,
        externalId: true,
        posterUrl: true,
        backdropUrl: true,
        title: true,
      },
    });

    const movieMap = new Map(movies.map((m) => [m.externalId || m.id, m]));

    return rooms.map((room) => {
      const domainRoom = this.mapToDomain(room);
      // Try mapping by externalId (preferred) or just direct match if it happens to be UUID
      const movie = movieMap.get(room.movieId);

      if (movie) {
        domainRoom.movie = {
          id: movie.id,
          poster: movie.posterUrl || undefined,
          posterUrl: movie.posterUrl || undefined,
          backdropUrl: movie.backdropUrl || undefined,
          title: movie.title,
        };
      }
      return domainRoom;
    });
  }

  async findByOwnerId(ownerId: string): Promise<Room[]> {
    const rooms = await this.prisma.watchTogetherRoom.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'desc' },
    });
    return rooms.map(this.mapToDomain);
  }

  async update(id: string, data: Partial<Room>): Promise<Room> {
    // We only update specific fields, mapped from domain partial
    const updateData: any = {};
    if (data.title) updateData.title = data.title;
    if (data.status) updateData.status = data.status as any;
    if (data.visibility) updateData.visibility = data.visibility as any;

    // For sync state updates, use updateSyncState usually, but flexible here
    if (data.syncState) {
      updateData.syncState = data.syncState.state;
      updateData.videoTime = data.syncState.videoTime;
      updateData.serverTime = BigInt(Math.floor(data.syncState.serverTime)); // Ensure integer
      updateData.playbackRate = data.syncState.playbackRate;
    }

    const room = await this.prisma.watchTogetherRoom.update({
      where: { id },
      data: updateData,
    });
    return this.mapToDomain(room);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.watchTogetherRoom.delete({
      where: { id },
    });
  }

  async updateSyncState(roomId: string, syncState: SyncState): Promise<void> {
    await this.prisma.watchTogetherRoom.update({
      where: { id: roomId },
      data: {
        syncState: syncState.state,
        videoTime: syncState.videoTime,
        serverTime: BigInt(Math.floor(syncState.serverTime)), // Convert to integer
        playbackRate: syncState.playbackRate,
      },
    });
  }

  async updateEpisode(
    roomId: string,
    currentEpisode: number,
    serverIndex: number,
  ): Promise<void> {
    await this.prisma.watchTogetherRoom.update({
      where: { id: roomId },
      data: {
        currentEpisode,
        serverIndex,
        // Reset sync state when changing episode
        syncState: 'paused',
        videoTime: 0,
        serverTime: BigInt(Date.now()),
        playbackRate: 1.0,
      },
    });
  }

  async addParticipant(data: CreateParticipantData): Promise<Participant> {
    // Check if participant already exists
    const existing = await this.prisma.watchTogetherParticipant.findUnique({
      where: { userId_roomId: { userId: data.userId, roomId: data.roomId } },
    });

    let participant;
    if (existing) {
      // Update existing participant (rejoin scenario)
      participant = await this.prisma.watchTogetherParticipant.update({
        where: { userId_roomId: { userId: data.userId, roomId: data.roomId } },
        data: {
          role: data.role,
          socketId: data.socketId,
          agoraUid: data.agoraUid,
          joinedAt: new Date(), // Update join time
        },
        include: {
          user: { select: { name: true, avatar: true } },
        },
      });
    } else {
      // Create new participant
      participant = await this.prisma.watchTogetherParticipant.create({
        data: {
          userId: data.userId,
          roomId: data.roomId,
          role: data.role,
          socketId: data.socketId,
          agoraUid: data.agoraUid,
        },
        include: {
          user: { select: { name: true, avatar: true } },
        },
      });

      // Only increment if new participant
      await this.prisma.watchTogetherRoom.update({
        where: { id: data.roomId },
        data: { currentParticipants: { increment: 1 } },
      });
    }

    return this.mapParticipantToDomain(participant);
  }

  async removeParticipant(userId: string, roomId: string): Promise<void> {
    await this.prisma.watchTogetherParticipant.deleteMany({
      where: { userId, roomId },
    });

    // Perform atomic decrement
    await this.prisma.watchTogetherRoom.update({
      where: { id: roomId },
      data: { currentParticipants: { decrement: 1 } },
    });
  }

  async findParticipantsByRoomId(roomId: string): Promise<Participant[]> {
    const participants = await this.prisma.watchTogetherParticipant.findMany({
      where: { roomId },
      include: { user: { select: { name: true, avatar: true } } },
    });
    return participants.map(this.mapParticipantToDomain);
  }

  async findParticipantByUserAndRoom(
    userId: string,
    roomId: string,
  ): Promise<Participant | null> {
    const participant = await this.prisma.watchTogetherParticipant.findUnique({
      where: { userId_roomId: { userId, roomId } },
      include: { user: { select: { name: true, avatar: true } } },
    });
    return participant ? this.mapParticipantToDomain(participant) : null;
  }

  async updateParticipantRole(
    userId: string,
    roomId: string,
    role: ParticipantRole,
  ): Promise<Participant> {
    const participant = await this.prisma.watchTogetherParticipant.update({
      where: { userId_roomId: { userId, roomId } },
      data: { role },
      include: { user: { select: { name: true, avatar: true } } },
    });
    return this.mapParticipantToDomain(participant);
  }

  async createMessage(data: CreateMessageData): Promise<RoomMessage> {
    const message = await this.prisma.watchTogetherMessage.create({
      data: {
        roomId: data.roomId,
        userId: data.userId,
        content: data.content,
        type: data.type,
      },
      include: { user: { select: { name: true, avatar: true } } },
    });
    return this.mapMessageToDomain(message);
  }

  async findMessagesByRoomId(
    roomId: string,
    limit: number,
  ): Promise<RoomMessage[]> {
    const messages = await this.prisma.watchTogetherMessage.findMany({
      where: { roomId },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, avatar: true } } },
    });
    // Reverse to show oldest first if needed, but usually UI handles it. Descending is good for fetching latest.
    return messages.map(this.mapMessageToDomain);
  }

  private mapToDomain(prismaRoom: any): Room {
    return {
      id: prismaRoom.id,
      ownerId: prismaRoom.ownerId,
      movieId: prismaRoom.movieId,
      currentEpisode: prismaRoom.currentEpisode,
      serverIndex: prismaRoom.serverIndex,
      title: prismaRoom.title,
      visibility: prismaRoom.visibility as RoomVisibility,
      password: prismaRoom.password,
      maxParticipants: prismaRoom.maxParticipants,
      currentParticipants: prismaRoom.currentParticipants,
      status: prismaRoom.status as RoomStatus,
      agoraChannelName: prismaRoom.agoraChannelName,
      createdAt: prismaRoom.createdAt,
      updatedAt: prismaRoom.updatedAt,
      syncState: {
        state: (prismaRoom.syncState as 'playing' | 'paused') || 'paused',
        videoTime: prismaRoom.videoTime ?? 0,
        serverTime: prismaRoom.serverTime
          ? Number(prismaRoom.serverTime)
          : Date.now(),
        playbackRate: prismaRoom.playbackRate ?? 1.0,
      },
      participants: prismaRoom.participants
        ? prismaRoom.participants.map((p) => this.mapParticipantToDomain(p))
        : [],
      owner: prismaRoom.owner
        ? { name: prismaRoom.owner.name, avatar: prismaRoom.owner.avatar }
        : undefined,
    };
  }

  private mapParticipantToDomain(prismaParticipant: any): Participant {
    return {
      id: prismaParticipant.id,
      userId: prismaParticipant.userId,
      roomId: prismaParticipant.roomId,
      role: prismaParticipant.role,
      isVideoEnabled: prismaParticipant.isVideoEnabled,
      isAudioEnabled: prismaParticipant.isAudioEnabled,
      socketId: prismaParticipant.socketId,
      agoraUid: prismaParticipant.agoraUid,
      joinedAt: prismaParticipant.joinedAt,
      user: prismaParticipant.user
        ? {
            name: prismaParticipant.user.name,
            avatar: prismaParticipant.user.avatar,
          }
        : undefined,
    };
  }

  private mapMessageToDomain(prismaMessage: any): RoomMessage {
    return {
      id: prismaMessage.id,
      roomId: prismaMessage.roomId,
      userId: prismaMessage.userId,
      content: prismaMessage.content,
      type: prismaMessage.type,
      createdAt: prismaMessage.createdAt,
      user: prismaMessage.user
        ? {
            name: prismaMessage.user.name,
            avatar: prismaMessage.user.avatar,
          }
        : undefined,
    };
  }
}
