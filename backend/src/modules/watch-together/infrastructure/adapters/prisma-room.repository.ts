import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomInt, randomUUID } from 'crypto';
import { PrismaService } from '@/shared/infrastructure/prisma';
import {
  NewParticipant,
  NewRoom,
  ParticipantRole,
  Room,
  RoomError,
  RoomMessage,
  RoomParticipant,
  RoomRepositoryPort,
  Timeline,
} from '../../domain';

const PERSON = { select: { name: true, avatar: true } } as const;
const PARTICIPANTS = { participants: { include: { user: PERSON } } } as const;
const LISTED = { owner: PERSON, _count: { select: { participants: true } } } as const;
const MOVIE = { id: true, externalId: true, slug: true, title: true, posterUrl: true, backdropUrl: true } as const;

/** A room nobody has entered yet stays in the public list this long, so that its host has time to. */
const NEW_ROOM_MS = 30 * 60_000;
const CODE_ATTEMPTS = 10;

type Row = Prisma.WatchTogetherRoomGetPayload<object> & {
  participants?: RoomParticipant[];
  owner?: Room['owner'];
  _count?: { participants: number };
};

@Injectable()
export class PrismaRoomRepository implements RoomRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async create({ passwordHash, ...data }: NewRoom): Promise<Room> {
    for (let attempt = 1; ; attempt++) {
      try {
        const row = await this.prisma.watchTogetherRoom.create({
          data: {
            ...data,
            password: passwordHash,
            // People type it, so it is short; looking codes up is limited per account.
            publicCode: String(randomInt(100_000, 1_000_000)),
            agoraChannelName: `room_${randomUUID()}`,
            serverTime: BigInt(Date.now()),
          },
        });
        return (await this.toRooms([row]))[0];
      } catch (error) {
        const codeTaken = (error as { code?: string }).code === 'P2002';
        if (!codeTaken || attempt >= CODE_ATTEMPTS) throw error;
      }
    }
  }

  async find(where: { id: string } | { publicCode: string }): Promise<Room | null> {
    const row = await this.prisma.watchTogetherRoom.findUnique({ where, include: PARTICIPANTS });
    return row && (await this.toRooms([row]))[0];
  }

  async listPublic(limit: number): Promise<Room[]> {
    const rows = await this.prisma.watchTogetherRoom.findMany({
      where: {
        visibility: 'PUBLIC',
        status: { not: 'ENDED' },
        OR: [{ participants: { some: {} } }, { createdAt: { gte: new Date(Date.now() - NEW_ROOM_MS) } }],
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: LISTED,
    });
    return this.toRooms(rows);
  }

  async listOwned(ownerId: string, limit: number): Promise<Room[]> {
    const rows = await this.prisma.watchTogetherRoom.findMany({
      where: { ownerId, status: { not: 'ENDED' } },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: LISTED,
    });
    return this.toRooms(rows);
  }

  async delete(id: string): Promise<boolean> {
    return (await this.prisma.watchTogetherRoom.deleteMany({ where: { id } })).count > 0;
  }

  async deleteEmptyBefore(createdBefore: Date): Promise<number> {
    const { count } = await this.prisma.watchTogetherRoom.deleteMany({
      where: { createdAt: { lt: createdBefore }, participants: { none: {} } },
    });
    return count;
  }

  async seat({ roomId, userId, role, socketId }: NewParticipant): Promise<RoomParticipant> {
    // Only the web app's voice chat uses this number; it has to differ between the people in a room.
    const agoraUid = randomInt(1, 2 ** 31);
    return this.prisma.$transaction(async (tx) => {
      // Holding the row makes joins take turns, or two people could take the last seat.
      const [room] = await tx.$queryRaw<{ max: number }[]>`
        SELECT "maxParticipants" AS max FROM public.watch_together_rooms WHERE id = ${roomId} FOR UPDATE`;
      if (!room) throw new RoomError('ROOM_NOT_FOUND');
      const where = { userId_roomId: { userId, roomId } };
      const present = await tx.watchTogetherParticipant.count({ where: { userId, roomId } });
      if (
        !present &&
        role !== 'OWNER' &&
        (await tx.watchTogetherParticipant.count({ where: { roomId } })) >= room.max
      ) {
        throw new RoomError('ROOM_FULL');
      }
      return tx.watchTogetherParticipant.upsert({
        where,
        create: { userId, roomId, role, socketId, agoraUid },
        update: { role, socketId, agoraUid, joinedAt: new Date() },
        include: { user: PERSON },
      });
    });
  }

  async reseat(roomId: string, userId: string, socketId: string): Promise<RoomParticipant | null> {
    const { count } = await this.prisma.watchTogetherParticipant.updateMany({
      where: { roomId, userId },
      data: { socketId },
    });
    if (!count) return null;
    return this.prisma.watchTogetherParticipant.findUnique({
      where: { userId_roomId: { userId, roomId } },
      include: { user: PERSON },
    });
  }

  async unseat(roomId: string, userId: string, socketId?: string): Promise<boolean> {
    const { count } = await this.prisma.watchTogetherParticipant.deleteMany({ where: { roomId, userId, socketId } });
    return count > 0;
  }

  async roleOf(roomId: string, userId: string): Promise<ParticipantRole | undefined> {
    const seat = await this.prisma.watchTogetherParticipant.findUnique({
      where: { userId_roomId: { userId, roomId } },
      select: { role: true },
    });
    return seat?.role;
  }

  async timeline(id: string): Promise<(Timeline & { currentEpisode: number }) | null> {
    const row = await this.prisma.watchTogetherRoom.findUnique({
      where: { id },
      select: { syncState: true, videoTime: true, serverTime: true, playbackRate: true, currentEpisode: true },
    });
    return row && { ...toTimeline(row), currentEpisode: row.currentEpisode };
  }

  playing(id: string): Promise<{ currentEpisode: number; serverIndex: number } | null> {
    return this.prisma.watchTogetherRoom.findUnique({
      where: { id },
      select: { currentEpisode: true, serverIndex: true },
    });
  }

  async saveTimeline(id: string, timeline: Timeline, episode?: { currentEpisode: number; serverIndex: number }) {
    await this.prisma.watchTogetherRoom.updateMany({
      where: { id },
      data: {
        syncState: timeline.state,
        videoTime: timeline.videoTime,
        serverTime: BigInt(Math.floor(timeline.serverTime)),
        playbackRate: timeline.playbackRate,
        ...episode,
      },
    });
  }

  addMessage(roomId: string, userId: string, content: string): Promise<RoomMessage> {
    return this.prisma.watchTogetherMessage.create({ data: { roomId, userId, content }, include: { user: PERSON } });
  }

  async messages(roomId: string, limit: number): Promise<RoomMessage[]> {
    const rows = await this.prisma.watchTogetherMessage.findMany({
      where: { roomId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { user: PERSON },
    });
    return rows.reverse();
  }

  /** A room names its movie by slug, TMDB id or our id, depending on the client that made it. */
  private async toRooms(rows: Row[]): Promise<Room[]> {
    const names = [...new Set(rows.map((r) => r.movieId))];
    const movies = names.length
      ? await this.prisma.movie.findMany({
          where: { OR: [{ id: { in: names } }, { slug: { in: names } }, { externalId: { in: names } }] },
          select: MOVIE,
        })
      : [];
    return rows.map((row) => {
      const { syncState: _s, videoTime: _v, serverTime: _t, playbackRate: _p, _count, ...room } = row;
      const movie = movies.find((m) => [m.id, m.slug, m.externalId].includes(row.movieId));
      return {
        ...room,
        syncState: toTimeline(row),
        currentParticipants: _count?.participants ?? row.participants?.length ?? 0,
        movie: movie
          ? {
              id: movie.id,
              externalId: movie.externalId,
              slug: movie.slug,
              title: movie.title,
              posterUrl: movie.posterUrl,
              backdropUrl: movie.backdropUrl,
            }
          : { title: row.title, posterUrl: row.posterUrl, backdropUrl: row.backdropUrl },
      };
    });
  }
}

function toTimeline(row: Pick<Row, 'syncState' | 'videoTime' | 'serverTime' | 'playbackRate'>): Timeline {
  return {
    state: row.syncState === 'playing' ? 'playing' : 'paused',
    videoTime: row.videoTime,
    serverTime: Number(row.serverTime) || Date.now(),
    playbackRate: row.playbackRate,
  };
}
