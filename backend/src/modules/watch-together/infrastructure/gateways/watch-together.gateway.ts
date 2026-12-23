import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { HttpException, HttpStatus, Injectable, Inject, Logger } from '@nestjs/common';
import { JoinRoomUseCase } from '../../application/use-cases/join-room.use-case';
import { GetRoomUseCase } from '../../application/use-cases/get-room.use-case';
import { SyncPlaybackUseCase } from '../../application/use-cases/sync-playback.use-case';
import { SendChatMessageUseCase } from '../../application/use-cases/send-chat-message.use-case';
import { LeaveRoomUseCase } from '../../application/use-cases/leave-room.use-case';
import { JoinRoomDto } from '../../application/dto/join-room.dto';
import { PlaybackControlDto } from '../../application/dto/playback-control.dto';
import { ChatMessageDto } from '../../application/dto/chat-message.dto';
import {
  IRoomRepository,
  ROOM_REPOSITORY,
} from '../../domain/ports/room.repository.port';
import { RoomCacheService } from '../services/room-cache.service';
import { resolveImageFieldsInTree } from '@/shared/infrastructure/cdn/cdn.util';
import { TOKEN_SERVICE, TokenPayload, TokenServicePort } from '@/modules/auth/domain';
import { hasPremiumAccess } from '@/shared/domain';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import {
  SlidingWindowLimiter,
  canControlPlayback,
  extractAccessToken,
  sanitizeChatContent,
  sanitizeControl,
} from './ws-security';

const CONTROL_THROTTLE_MS = 200;
const MAX_EPISODE = 5000;
const MAX_SERVER_INDEX = 50;
const ALLOWED_REACTIONS = new Set(['❤️', '😂', '😮', '👏', '🔥']);

/**
 * Real-time channel for watch-together rooms.
 *
 * Identity comes only from the verified JWT in the handshake (`auth.token`);
 * `userId` fields in client payloads are ignored. A socket may only act on the
 * room it has successfully joined, and only OWNER/MODERATOR may control playback.
 */
@WebSocketGateway({
  namespace: '/watch-together',
  // Browsers only: native clients send no Origin header. Same allow-list as the REST API.
  cors: {
    origin: process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim())
      : [process.env.FRONTEND_URL].filter(Boolean),
    credentials: true,
  },
  // Detect dead mobile connections quickly instead of waiting for TCP timeouts.
  pingInterval: 20000,
  pingTimeout: 20000,
})
@Injectable()
export class WatchTogetherGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(WatchTogetherGateway.name);

  @WebSocketServer()
  public server: Server;

  private heartbeatIntervals: Map<string, NodeJS.Timeout> = new Map();
  private clientRoomMap: Map<
    string,
    { userId: string; roomId: string; role: string }
  > = new Map();
  private userSocketMap: Map<string, string> = new Map(); // userId -> socketId
  private disconnectTimeouts: Map<string, NodeJS.Timeout> = new Map(); // userId -> Timeout

  // Flood protection. Throttle maps are keyed by room and dropped when the room empties.
  private readonly lastSyncTimestamp = new Map<string, number>();
  private readonly lastSeekTimestamp = new Map<string, number>();
  private readonly controlLimiter = new SlidingWindowLimiter(20, 1000);
  private readonly chatLimiter = new SlidingWindowLimiter(5, 5000);
  private readonly reactionLimiter = new SlidingWindowLimiter(10, 1000);
  // Room passwords are short: without a cap one socket could try them all. Keyed by user and room, and kept across
  // reconnects.
  private readonly passwordLimiter = new SlidingWindowLimiter(5, 60_000);

  constructor(
    private readonly joinRoomUseCase: JoinRoomUseCase,
    private readonly getRoomUseCase: GetRoomUseCase,
    private readonly syncPlaybackUseCase: SyncPlaybackUseCase,
    private readonly sendChatMessageUseCase: SendChatMessageUseCase,
    private readonly leaveRoomUseCase: LeaveRoomUseCase,
    private readonly roomCacheService: RoomCacheService,
    @Inject(ROOM_REPOSITORY)
    private readonly roomRepository: IRoomRepository,
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: TokenServicePort,
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
  ) {}

  handleConnection(client: Socket) {
    const token = extractAccessToken(client.handshake as any);
    const payload = token ? this.tokenService.verifyAccessToken(token) : null;
    if (!payload?.userId) {
      client.emit('error', { message: 'Unauthorized', code: 401 });
      client.disconnect(true);
      return;
    }
    client.data.userId = payload.userId;
    // Socket.IO does not wait for this method, so the handlers that let a socket into a room await `ready`.
    client.data.ready = this.requireLiveSession(client, payload);
    this.logger.debug(`Client connected: ${client.id} (user ${payload.userId})`);
  }

  /**
   * The signature alone outlives a logout or a password change. As on the REST side, the Redis session decides whether
   * the token is still good and whether the user is premium. Fails closed.
   */
  private async requireLiveSession(client: Socket, payload: TokenPayload): Promise<void> {
    let session: any = null;
    try {
      const raw = await this.redis.get(`session:${payload.sessionId}`);
      session = typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch (error) {
      this.logger.error('Could not check the socket session', error as Error);
    }
    if (session?.userId === payload.userId && hasPremiumAccess(session)) return;
    client.data.userId = undefined;
    client.emit('error', { message: 'Unauthorized', code: 401 });
    client.disconnect(true);
  }

  async handleDisconnect(client: Socket) {
    const socketId = client.id;
    const info = this.clientRoomMap.get(socketId);

    if (!info) return;

    const { userId, roomId } = info;

    // Check if this is the active socket for the user
    if (this.userSocketMap.get(userId) !== socketId) {
      this.clientRoomMap.delete(socketId);
      return;
    }

    // This IS the active socket: give the user 15s to reconnect before leaving.
    const timeout = setTimeout(async () => {
      try {
        // Before leaving, check if we need to persist state from cache to DB
        const roomSockets = await this.server.in(roomId).fetchSockets();
        if (roomSockets.length === 0) {
          const cachedState = await this.roomCacheService.getRoomState(roomId);
          if (cachedState) {
            await this.syncPlaybackUseCase.execute(
              userId,
              roomId,
              cachedState as any,
              true,
            );
          }
          this.releaseRoom(roomId);
        }

        await this.leaveRoomUseCase.execute(userId, roomId);
      } catch (error) {
        this.logger.error('Error in final leave after grace period', error as Error);
      } finally {
        this.disconnectTimeouts.delete(userId);
        this.userSocketMap.delete(userId);
        this.clientRoomMap.delete(socketId);
        this.controlLimiter.delete(userId);
        this.chatLimiter.delete(userId);
        this.reactionLimiter.delete(userId);
      }
    }, 15000);

    this.disconnectTimeouts.set(userId, timeout);
  }

  /** Authenticated user of this socket, or null (and an error event) if none. */
  private userOf(client: Socket): string | null {
    const userId = client.data?.userId;
    if (typeof userId === 'string' && userId) return userId;
    client.emit('error', { message: 'Unauthorized', code: 401 });
    return null;
  }

  /** Membership of the room this socket has successfully joined. */
  private membership(client: Socket, roomId: unknown) {
    const info = this.clientRoomMap.get(client.id);
    if (!info || typeof roomId !== 'string' || info.roomId !== roomId) return null;
    return info;
  }

  @SubscribeMessage('joinRoom')
  async handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: string; password?: string },
  ) {
    await client.data.ready;
    const userId = this.userOf(client);
    if (!userId) return { event: 'error', error: 'Unauthorized' };
    const { roomId, password } = payload ?? ({} as any);

    try {
      if (typeof roomId !== 'string' || !roomId) throw new Error('roomId is required');

      const attemptKey = `${userId}:${roomId}`;
      if (password && !this.passwordLimiter.allow(attemptKey, Date.now())) {
        throw new HttpException('Bạn thử mật khẩu quá nhiều lần, hãy đợi một phút', HttpStatus.TOO_MANY_REQUESTS);
      }

      // Authorize first: only then may the socket listen to the room channel.
      const result = await this.joinRoomUseCase.execute(
        userId,
        { roomId, password },
        client.id,
      );
      this.passwordLimiter.delete(attemptKey);

      const pendingTimeout = this.disconnectTimeouts.get(userId);
      if (pendingTimeout) {
        clearTimeout(pendingTimeout);
        this.disconnectTimeouts.delete(userId);
      }

      const previous = this.clientRoomMap.get(client.id);
      if (previous && previous.roomId !== roomId) client.leave(previous.roomId);
      client.join(roomId);

      resolveImageFieldsInTree(result);

      // Track connection in memory
      this.clientRoomMap.set(client.id, {
        userId,
        roomId,
        role: String(result.participant.role),
      });
      this.userSocketMap.set(userId, client.id);

      // Check cache first for sync state
      let syncState = result.room.syncState;
      const cachedState = await this.roomCacheService.getRoomState(roomId);
      if (cachedState) {
        syncState = cachedState;
      }

      // Send initial timeline state to the joining user
      if (syncState) {
        client.emit('timeline-sync', this.currentTimeline(syncState));
      }

      // Start heartbeat sync for this room if not already started
      this.startHeartbeatSync(roomId);

      // Broadcast to all other participants in the room
      this.server.to(roomId).emit('participant-joined', result.participant);

      return {
        event: 'joinedRoom',
        data: {
          ...result,
          room: (() => {
            const { password, ...safeRoom } = result.room as any;
            return safeRoom;
          })(),
        },
      };
    } catch (error: any) {
      this.logger.warn(`joinRoom failed for ${userId}: ${error?.message}`);
      client.emit('error', {
        message: error.message || 'Failed to join room',
        code: error.status || 500,
      });
      return {
        event: 'error',
        error: error.message || 'Failed to join room',
      };
    }
  }

  @SubscribeMessage('leaveRoom')
  async handleLeaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: string; isIntentionalClose?: boolean },
  ) {
    const userId = this.userOf(client);
    if (!userId) return;
    const info = this.membership(client, payload?.roomId);
    if (!info) return;
    const { roomId } = info;
    const isIntentionalClose = payload.isIntentionalClose === true;

    // Clear pending timeout if exists
    const pendingTimeout = this.disconnectTimeouts.get(userId);
    if (pendingTimeout) {
      clearTimeout(pendingTimeout);
      this.disconnectTimeouts.delete(userId);
    }

    await this.leaveRoomUseCase.execute(userId, roomId, isIntentionalClose);

    client.leave(roomId);
    this.clientRoomMap.delete(client.id);
    this.userSocketMap.delete(userId);
    this.controlLimiter.delete(userId);
    this.chatLimiter.delete(userId);
    this.reactionLimiter.delete(userId);

    // Stop heartbeat if no more clients in room, persist state if not closing room
    const roomSockets = await this.server.in(roomId).fetchSockets();
    if (roomSockets.length === 0) {
      if (!isIntentionalClose) {
        const cachedState = await this.roomCacheService.getRoomState(roomId);
        if (cachedState) {
          await this.syncPlaybackUseCase.execute(
            userId,
            roomId,
            cachedState as any,
            true,
          );
        }
      }
      this.releaseRoom(roomId);
      await this.roomCacheService.deleteRoomState(roomId);
    }

    return { event: 'leftRoom' };
  }

  @SubscribeMessage('playbackControl')
  async handlePlaybackControl(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: string; control: unknown },
  ) {
    const userId = this.userOf(client);
    if (!userId) return;
    const info = this.membership(client, payload?.roomId);
    if (!info) return;
    if (!canControlPlayback(info.role)) return;

    const now = Date.now();
    const control = sanitizeControl(payload.control, now);
    if (!control) return;
    const { roomId } = info;

    if (!this.controlLimiter.allow(userId, now)) return;

    // Only the high-frequency commands are throttled. PLAY/PAUSE are discrete
    // user actions and must never be dropped: losing one desyncs the room.
    if (control.action === 'SYNC' || control.action === 'SEEK') {
      const map = control.action === 'SYNC' ? this.lastSyncTimestamp : this.lastSeekTimestamp;
      if (now - (map.get(roomId) ?? 0) < CONTROL_THROTTLE_MS) return;
      map.set(roomId, now);
    }

    // Cache (flushed to Upstash periodically) instead of hitting the DB on every command.
    await this.roomCacheService.setRoomState(roomId, {
      state: control.state,
      videoTime: control.videoTime,
      serverTime: control.serverTime,
      playbackRate: control.playbackRate,
    });

    if (control.action !== 'SYNC') {
      this.roomCacheService
        .flushToUpstash(roomId)
        .catch((err) => this.logger.error('Immediate flush failed', err));
    }

    // Broadcast timeline state to all participants (excluding sender)
    client.to(roomId).emit('timeline-sync', {
      state: control.state,
      videoTime: control.videoTime,
      serverTime: control.serverTime,
      playbackRate: control.playbackRate,
    });
  }

  @SubscribeMessage('rejoinRoom')
  async handleRejoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: string },
  ) {
    await client.data.ready;
    const userId = this.userOf(client);
    if (!userId) return { status: 'expired' };
    const roomId = payload?.roomId;
    if (typeof roomId !== 'string' || !roomId) return { status: 'expired' };

    // The user must still be a participant (not removed after the grace period).
    const room = await this.getRoomUseCase.execute(roomId);
    const me = room?.participants?.find((p) => p.userId === userId);
    if (!me) return { status: 'expired' };

    const pendingTimeout = this.disconnectTimeouts.get(userId);
    if (pendingTimeout) {
      clearTimeout(pendingTimeout);
      this.disconnectTimeouts.delete(userId);
    }

    client.join(roomId);
    this.clientRoomMap.set(client.id, { userId, roomId, role: String(me.role) });
    this.userSocketMap.set(userId, client.id);
    this.startHeartbeatSync(roomId);

    // Catch up from cache first
    const cachedState = await this.roomCacheService.getRoomState(roomId);
    const syncState: any = cachedState ?? room?.syncState;
    if (syncState) {
      client.emit('timeline-sync', this.currentTimeline(syncState));
    }

    resolveImageFieldsInTree(me);
    this.server.to(roomId).emit('participant-joined', me);

    return { status: 'success' };
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket) {
    // Respond with server time for clock synchronization
    client.emit('pong', { serverTime: Date.now() });
  }

  @SubscribeMessage('chatMessage')
  async handleChatMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: string; message: ChatMessageDto },
  ) {
    const userId = this.userOf(client);
    if (!userId) return;
    const info = this.membership(client, payload?.roomId);
    if (!info) return;

    const content = sanitizeChatContent((payload.message as any)?.content);
    if (!content) return;
    if (!this.chatLimiter.allow(userId, Date.now())) {
      client.emit('error', { message: 'Bạn gửi tin nhắn quá nhanh', code: 429 });
      return;
    }

    // Clients may only send plain text; SYSTEM/other types are server-side only.
    await this.sendChatMessageUseCase.execute(userId, info.roomId, {
      content,
      type: 'TEXT' as any,
    });
  }

  @SubscribeMessage('changeEpisode')
  async handleChangeEpisode(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: { roomId: string; currentEpisode: number; serverIndex: number },
  ) {
    const userId = this.userOf(client);
    if (!userId) return;
    const info = this.membership(client, payload?.roomId);
    if (!info) return;
    const { roomId } = info;
    const { currentEpisode, serverIndex } = payload;

    if (
      !Number.isInteger(currentEpisode) ||
      currentEpisode < 1 ||
      currentEpisode > MAX_EPISODE ||
      !Number.isInteger(serverIndex) ||
      serverIndex < 0 ||
      serverIndex > MAX_SERVER_INDEX
    ) {
      return;
    }

    // Authorization against the database, not the cached role: only OWNER or MODERATOR.
    const room = await this.getRoomUseCase.execute(roomId);
    if (!room) return;
    const participant = room.participants?.find((p) => p.userId === userId);
    if (!participant || !canControlPlayback(String(participant.role))) {
      this.logger.warn(`Unauthorized episode change by ${userId} in room ${roomId}`);
      return;
    }

    // Preserve video time only when switching server on the same episode.
    let newVideoTime = 0;
    const cachedState = await this.roomCacheService.getRoomState(roomId);
    const syncState = cachedState || room.syncState;
    if (room.currentEpisode === currentEpisode && syncState) {
      newVideoTime = this.currentTimeline(syncState).videoTime;
    }

    await this.roomRepository.updateEpisode(
      roomId,
      currentEpisode,
      serverIndex,
      newVideoTime,
    );

    const now = Date.now();
    await this.roomCacheService.setRoomState(roomId, {
      state: 'paused',
      videoTime: newVideoTime,
      serverTime: now,
      playbackRate: 1.0,
      currentEpisode,
      serverIndex,
    });

    this.server.to(roomId).emit('episodeChanged', { currentEpisode, serverIndex });
    this.server.to(roomId).emit('timeline-sync', {
      state: 'paused',
      videoTime: newVideoTime,
      serverTime: now,
      playbackRate: 1.0,
    });
  }

  /** Timeline projected to "now" from a stored sync state. */
  private currentTimeline(syncState: {
    state: string;
    videoTime: number;
    serverTime: number | bigint;
    playbackRate: number;
  }) {
    const now = Date.now();
    const elapsed = (now - Number(syncState.serverTime)) / 1000;
    const videoTime =
      syncState.state === 'playing'
        ? syncState.videoTime + Math.max(0, elapsed) * syncState.playbackRate
        : syncState.videoTime;
    return {
      state: syncState.state,
      videoTime,
      serverTime: now,
      playbackRate: syncState.playbackRate,
    };
  }

  /** Free per-room timers and throttle state once the room has no sockets. */
  private releaseRoom(roomId: string) {
    this.stopHeartbeatSync(roomId);
    this.lastSyncTimestamp.delete(roomId);
    this.lastSeekTimestamp.delete(roomId);
  }

  /**
   * Start heartbeat sync for a room
   * Broadcasts timeline state every 10 seconds (safety net — client host sends every 3s)
   */
  private startHeartbeatSync(roomId: string) {
    // Don't start if already running
    if (this.heartbeatIntervals.has(roomId)) {
      return;
    }

    const interval = setInterval(async () => {
      try {
        // CHECK CACHE FIRST - Avoid DB lookup every 10 seconds
        let syncState = await this.roomCacheService.getRoomState(roomId);

        if (!syncState) {
          // Fallback to DB if cache is empty using lightweight query
          const roomSync = await this.roomRepository.findSyncStateById(roomId);
          if (roomSync) {
            syncState = {
              state: roomSync.state,
              videoTime: roomSync.videoTime,
              serverTime: roomSync.serverTime,
              playbackRate: roomSync.playbackRate,
            };
          }

          // Populate cache if we found it in DB
          if (syncState) {
            await this.roomCacheService.setRoomState(roomId, syncState as any);
          }
        }

        if (syncState) {
          this.server.to(roomId).emit('timeline-sync', this.currentTimeline(syncState));
        }
      } catch (error) {
        this.logger.error(`Error in heartbeat sync for room ${roomId}`, error as Error);
      }
    }, 10000); // Every 10 seconds

    interval.unref?.();
    this.heartbeatIntervals.set(roomId, interval);
  }

  /**
   * Stop heartbeat sync for a room
   */
  private stopHeartbeatSync(roomId: string) {
    const interval = this.heartbeatIntervals.get(roomId);
    if (interval) {
      clearInterval(interval);
      this.heartbeatIntervals.delete(roomId);
    }
  }

  /**
   * Floating reactions (hearts etc.). Relayed to the other members only and never persisted: the sender renders
   * its own locally. Identity and room come from the verified socket, the emoji must be on the allow-list.
   */
  @SubscribeMessage('reaction')
  handleReaction(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: string; emoji: string },
  ) {
    const userId = this.userOf(client);
    if (!userId) return;
    const info = this.membership(client, payload?.roomId);
    if (!info) return;
    if (typeof payload.emoji !== 'string' || !ALLOWED_REACTIONS.has(payload.emoji)) return;
    if (!this.reactionLimiter.allow(userId, Date.now())) return;
    client.to(info.roomId).emit('reaction', { userId, emoji: payload.emoji });
  }

  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: string; isTyping: boolean },
  ) {
    const userId = this.userOf(client);
    if (!userId) return;
    const info = this.membership(client, payload?.roomId);
    if (!info) return;
    client.to(info.roomId).emit('user-typing', {
      userId,
      isTyping: payload.isTyping === true,
    });
  }
}
