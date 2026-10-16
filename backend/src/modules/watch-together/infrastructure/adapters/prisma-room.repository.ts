import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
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

    // Generate a unique 6-digit public code
    let publicCode = '';
    let isUnique = false;
    let attempts = 0;
    while (!isUnique && attempts < 10) {
      publicCode = Math.floor(100000 + Math.random() * 900000).toString(); // 6 digits
      const existing = await this.prisma.watchTogetherRoom.findUnique({
        where: { publicCode },
      });
      if (!existing) {
        isUnique = true;
      }
      attempts++;
    }

    if (!isUnique) {
      // Fallback in highly improbable case of 10 collisions
      publicCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    }

    const room = await this.prisma.watchTogetherRoom.create({
      data: {
        publicCode,
        ownerId: data.ownerId,
        movieId: data.movieId,
        currentEpisode: data.currentEpisode || 1,
        serverIndex: data.serverIndex || 0,
        title: data.title,
        posterUrl: data.posterUrl,
        backdropUrl: data.backdropUrl,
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

  async findByPublicCode(publicCode: string): Promise<Room | null> {
    const room = await this.prisma.watchTogetherRoom.findUnique({
      where: { publicCode },
      include: {
        participants: {
          include: {
            user: { select: { name: true, avatar: true } },
          },
        },
      },
    });

    if (!room) return null;

    // Fetch movie data by multiple possible identifiers (slug, externalId, or UUID)
    const movie = await this.prisma.movie.findFirst({
      where: {
        OR: [
          { externalId: room.movieId },
          { id: room.movieId },
          { slug: room.movieId },
        ],
      },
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
    } else {
      (domainRoom as any).movie = {
        title: domainRoom.title,
        posterUrl: domainRoom.posterUrl,
        backdropUrl: domainRoom.backdropUrl,
      };
    }

    return domainRoom;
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

    // Fetch movie data by multiple possible identifiers (slug, externalId, or UUID)
    const movie = await this.prisma.movie.findFirst({
      where: {
        OR: [
          { externalId: room.movieId },
          { id: room.movieId },
          { slug: room.movieId },
        ],
      },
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
    } else {
      (domainRoom as any).movie = {
        title: domainRoom.title,
        posterUrl: domainRoom.posterUrl,
        backdropUrl: domainRoom.backdropUrl,
      };
    }

    return domainRoom;
  }

  async findSyncStateById(roomId: string): Promise<SyncState | null> {
    const room = await this.prisma.watchTogetherRoom.findUnique({
      where: { id: roomId },
      select: {
        syncState: true,
        videoTime: true,
        serverTime: true,
        playbackRate: true,
      },
    });

    if (!room) return null;

    return {
      state: (room.syncState as 'playing' | 'paused') || 'paused',
      videoTime: room.videoTime ?? 0,
      serverTime: room.serverTime ? Number(room.serverTime) : Date.now(),
      playbackRate: room.playbackRate ?? 1.0,
    };
  }

  async findPublicRooms(limit: number, offset: number): Promise<Room[]> {
    const rooms = await this.prisma.watchTogetherRoom.findMany({
      where: {
        visibility: RoomVisibility.PUBLIC as any,
        status: { not: RoomStatus.ENDED as any },
        // Hide abandoned rooms; a brand-new room gets a grace period for its host to join.
        OR: [
          { participants: { some: {} } },
          { createdAt: { gte: new Date(Date.now() - 30 * 60 * 1000) } },
        ],
      },
      take: limit,
      skip: offset,
      orderBy: { createdAt: 'desc' },
      include: {
        owner: { select: { name: true, avatar: true } },
        _count: { select: { participants: true } },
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
      where: {
        OR: [
          { externalId: { in: movieIds.filter(Boolean) } },
          { id: { in: movieIds } },
          { slug: { in: movieIds.filter(Boolean) } },
        ],
      },
      select: {
        id: true,
        externalId: true,
        slug: true,
        posterUrl: true,
        backdropUrl: true,
        title: true,
      },
    });

    const movieMap = new Map();
    movies.forEach((m) => {
      if (m.id) movieMap.set(m.id, m);
      if (m.externalId) movieMap.set(m.externalId, m);
      if (m.slug) movieMap.set(m.slug, m);
    });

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
      } else {
        // Fallback to room's stored poster and backdrop
        domainRoom.movie = {
          title: domainRoom.title,
          posterUrl: domainRoom.posterUrl,
          backdropUrl: domainRoom.backdropUrl,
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

  async findRoomsByOwner(
    ownerId: string,
    limit: number,
    offset: number,
  ): Promise<Room[]> {
    const rooms = await this.prisma.watchTogetherRoom.findMany({
      where: {
        ownerId,
        status: { not: RoomStatus.ENDED as any },
      },
      take: limit,
      skip: offset,
      orderBy: { createdAt: 'desc' },
      include: {
        owner: { select: { name: true, avatar: true } },
        _count: { select: { participants: true } },
      },
    });

    // Manual fetch movie details (matching logic in findPublicRooms)
    const movieIds = [...new Set(rooms.map((r) => r.movieId))];
    const movies = await this.prisma.movie.findMany({
      where: {
        OR: [
          { externalId: { in: movieIds.filter(Boolean) } },
          { id: { in: movieIds } },
          { slug: { in: movieIds.filter(Boolean) } },
        ],
      },
      select: {
        id: true,
        externalId: true,
        slug: true,
        posterUrl: true,
        backdropUrl: true,
        title: true,
      },
    });

    const movieMap = new Map();
    movies.forEach((m) => {
      if (m.id) movieMap.set(m.id, m);
      if (m.externalId) movieMap.set(m.externalId, m);
      if (m.slug) movieMap.set(m.slug, m);
    });

    return rooms.map((room) => {
      const domainRoom = this.mapToDomain(room);
      const movie = movieMap.get(room.movieId);

      if (movie) {
        domainRoom.movie = {
          id: movie.id,
          poster: movie.posterUrl || undefined,
          posterUrl: movie.posterUrl || undefined,
          backdropUrl: movie.backdropUrl || undefined,
          title: movie.title,
        };
      } else {
        domainRoom.movie = {
          title: domainRoom.title,
          posterUrl: domainRoom.posterUrl,
          backdropUrl: domainRoom.backdropUrl,
        };
      }
      return domainRoom;
    });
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

  async deleteStaleEmptyRooms(olderThan: Date): Promise<number> {
    const result = await this.prisma.watchTogetherRoom.deleteMany({
      where: { createdAt: { lt: olderThan }, participants: { none: {} } },
    });
    return result.count;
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
    videoTime: number = 0,
  ): Promise<void> {
    await this.prisma.watchTogetherRoom.update({
      where: { id: roomId },
      data: {
        currentEpisode,
        serverIndex,
        // Reset sync state when changing episode, but preserve time if provided
        syncState: 'paused',
        videoTime: videoTime,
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
    const deleteResult = await this.prisma.watchTogetherParticipant.deleteMany({
      where: { userId, roomId },
    });

    // Only decrement if someone was actually removed
    if (deleteResult.count > 0) {
      // Perform atomic decrement with safeguard
      // We use updateMany to include a condition that currentParticipants must be > 0
      await this.prisma.watchTogetherRoom.updateMany({
        where: {
          id: roomId,
          currentParticipants: { gt: 0 },
        },
        data: { currentParticipants: { decrement: 1 } },
      });
    }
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
      publicCode: prismaRoom.publicCode || prismaRoom.id, // Fallback gracefully if not generated
      ownerId: prismaRoom.ownerId,
      movieId: prismaRoom.movieId,
      currentEpisode: prismaRoom.currentEpisode,
      serverIndex: prismaRoom.serverIndex,
      title: prismaRoom.title,
      posterUrl: prismaRoom.posterUrl,
      backdropUrl: prismaRoom.backdropUrl,
      visibility: prismaRoom.visibility as RoomVisibility,
      password: prismaRoom.password,
      maxParticipants: prismaRoom.maxParticipants,
      currentParticipants:
        prismaRoom.participants?.length ??
        prismaRoom._count?.participants ??
        prismaRoom.currentParticipants,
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
