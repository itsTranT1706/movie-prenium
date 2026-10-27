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
import { Injectable, UseGuards, Inject, forwardRef } from '@nestjs/common';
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

// TODO: specialized AuthGuard for WS?
// For now, assuming client sends JWT in auth query or header, but typical NestJS usage
// requires a custom Guard or extracting use from socket manually.
// For simplicity, we'll skip AuthGuard implementation details here and assume we can get userId from handshake or payload.
// In a real app we'd use @UseGuards(WsJwtGuard) and @CurrentUser() decorator.

const ALLOWED_REACTIONS = new Set(['❤️', '😂', '😮', '👏', '🔥']);
const REACTION_LIMIT_PER_SECOND = 10;

@WebSocketGateway({
  namespace: '/watch-together',
  cors: { origin: '*' },
})
@Injectable()
export class WatchTogetherGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  public server: Server;

  private heartbeatIntervals: Map<string, NodeJS.Timeout> = new Map();
  private clientRoomMap: Map<string, { userId: string; roomId: string }> =
    new Map();
  private userSocketMap: Map<string, string> = new Map(); // userId -> socketId
  private disconnectTimeouts: Map<string, NodeJS.Timeout> = new Map(); // userId -> Timeout

  // Throttle maps to prevent event flooding (RoomId -> LastUpdateTimestamp)
  private readonly lastControlTimestamp = new Map<string, number>();
  private readonly lastSeekTimestamp = new Map<string, number>();
  private readonly reactionBuckets = new Map<
    string,
    { windowStart: number; count: number }
  >();

  constructor(
    private readonly joinRoomUseCase: JoinRoomUseCase,
    private readonly getRoomUseCase: GetRoomUseCase,
    private readonly syncPlaybackUseCase: SyncPlaybackUseCase,
    private readonly sendChatMessageUseCase: SendChatMessageUseCase,
    private readonly leaveRoomUseCase: LeaveRoomUseCase,
    private readonly roomCacheService: RoomCacheService,
    @Inject(ROOM_REPOSITORY)
    private readonly roomRepository: IRoomRepository,
  ) {}

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
    // Basic auth check could happen here
  }

  async handleDisconnect(client: Socket) {
    const socketId = client.id;
    this.reactionBuckets.delete(socketId);
    const info = this.clientRoomMap.get(socketId);

    if (!info) {
      console.log(`Client disconnected (no room info): ${socketId}`);
      return;
    }

    const { userId, roomId } = info;
    console.log(
      `Client disconnected: ${socketId} (User: ${userId}, Room: ${roomId})`,
    );

    // Check if this is the active socket for the user
    if (this.userSocketMap.get(userId) !== socketId) {
      console.log(`Ignoring disconnect for ghost socket: ${socketId}`);
      this.clientRoomMap.delete(socketId);
      return;
    }

    // This IS the active socket, start the grace period
    console.log(
      `Starting 15s grace period for user ${userId} in room ${roomId}`,
    );

    const timeout = setTimeout(async () => {
      console.log(`Grace period expired for user ${userId}. Finalizing leave.`);
      try {
        // Before leaving, check if we need to persist state from cache to DB
        const roomSockets = await this.server.in(roomId).fetchSockets();
        if (roomSockets.length === 0) {
          console.log(
            `Room ${roomId} is empty. Persisting final state from cache to DB.`,
          );
          const cachedState = await this.roomCacheService.getRoomState(roomId);
          if (cachedState) {
            await this.syncPlaybackUseCase.execute(
              userId,
              roomId,
              cachedState as any,
              true,
            );
          }
          this.stopHeartbeatSync(roomId);
        }

        await this.leaveRoomUseCase.execute(userId, roomId);
      } catch (error) {
        console.error('Error in final leave after grace period:', error);
      } finally {
        this.disconnectTimeouts.delete(userId);
        this.userSocketMap.delete(userId);
        this.clientRoomMap.delete(socketId);
      }
    }, 15000); // 15 seconds

    this.disconnectTimeouts.set(userId, timeout);
  }

  @SubscribeMessage('joinRoom')
  async handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: { roomId: string; password?: string; userId: string }, // UserId passed for now, ideally from JWT
  ) {
    // If using JWT guard, userId comes from request.user
    // For testing simplicity without full auth setup, we accept userId in payload (INSECURE for prod)
    // IMPORTANT: REPLACE WITH PROPER AUTH EXTRACTION
    const { userId, roomId, password } = payload;

    try {
      // Clear any pending disconnect timeout for this user
      const pendingTimeout = this.disconnectTimeouts.get(userId);
      if (pendingTimeout) {
        console.log(
          `Clearing pending disconnect timeout for user ${userId} on joinRoom`,
        );
        clearTimeout(pendingTimeout);
        this.disconnectTimeouts.delete(userId);
      }

      // Join socket to room channel
      client.join(roomId);

      const result = await this.joinRoomUseCase.execute(
        userId,
        { roomId, password },
        client.id,
      );

      resolveImageFieldsInTree(result);

      // Track connection in memory
      this.clientRoomMap.set(client.id, { userId, roomId });
      this.userSocketMap.set(userId, client.id);

      // Check cache first for sync state
      let syncState = result.room.syncState;
      const cachedState = await this.roomCacheService.getRoomState(roomId);
      if (cachedState) {
        syncState = cachedState;
      }

      // Send initial timeline state to the joining user
      if (syncState) {
        // Calculate current video time based on stored state
        const storedServerTime = Number(syncState.serverTime);
        const currentServerTime = Date.now();
        const elapsed = (currentServerTime - storedServerTime) / 1000; // seconds

        // Calculate current video time if playing
        const currentVideoTime =
          syncState.state === 'playing'
            ? syncState.videoTime + elapsed * syncState.playbackRate
            : syncState.videoTime;

        client.emit('timeline-sync', {
          state: syncState.state,
          videoTime: currentVideoTime,
          serverTime: currentServerTime,
          playbackRate: syncState.playbackRate,
        });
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
      console.error('Error joining room:', error);
      // Emit error to client
      client.emit('error', {
        message: error.message || 'Failed to join room',
        code: error.status || 500,
      });
      // Also return error in callback
      return {
        event: 'error',
        error: error.message || 'Failed to join room',
      };
    }
  }

  @SubscribeMessage('leaveRoom')
  async handleLeaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: { roomId: string; userId: string; isIntentionalClose?: boolean },
  ) {
    const { roomId, userId, isIntentionalClose } = payload;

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

    // Stop heartbeat if no more clients in room, persist state if not closing room
    const roomSockets = await this.server.in(roomId).fetchSockets();
    if (roomSockets.length === 0) {
      if (!isIntentionalClose) {
        console.log(
          `Room ${roomId} is empty after leaveRoom. Persisting final state from cache to DB.`,
        );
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
      this.stopHeartbeatSync(roomId);
      await this.roomCacheService.deleteRoomState(roomId);
    }

    return { event: 'leftRoom' };
  }

  @SubscribeMessage('playbackControl')
  async handlePlaybackControl(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: { roomId: string; userId: string; control: PlaybackControlDto },
  ) {
    const { roomId, userId, control } = payload;

    // SERVER-SIDE THROTTLING: Prevent event flooding
    const now = Date.now();
    const throttleMap =
      control.action === 'SEEK'
        ? this.lastSeekTimestamp
        : this.lastControlTimestamp;

    const lastUpdate = throttleMap.get(roomId) || 0;

    // If events are too close ( < 200ms), ignore to protect clients
    if (now - lastUpdate < 200) {
      // Optional: you could still update cache but skip broadcast,
      // but skipping everything is safer for sync stability
      return;
    }

    throttleMap.set(roomId, now);
    console.log('[Gateway] Received playbackControl (Throttled/Cached):', {
      roomId,
      userId,
      control,
    });

    // UPDATE CACHE INSTEAD OF DB
    await this.roomCacheService.setRoomState(roomId, {
      state: control.state,
      videoTime: control.videoTime,
      serverTime: control.serverTime,
      playbackRate: control.playbackRate,
    });

    if (
      control.action === 'PLAY' ||
      control.action === 'PAUSE' ||
      control.action === 'SEEK'
    ) {
      this.roomCacheService
        .flushToUpstash(roomId)
        .catch((err) => console.error('Immediate flush failed', err));
    }

    // Broadcast timeline state to all participants (excluding sender)
    const timelineSync = {
      state: control.state,
      videoTime: control.videoTime,
      serverTime: Math.floor(control.serverTime), // Ensure integer for consistency
      playbackRate: control.playbackRate,
    };

    client.to(roomId).emit('timeline-sync', timelineSync);
  }

  @SubscribeMessage('rejoinRoom')
  async handleRejoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: string; userId: string },
  ) {
    const { roomId, userId } = payload;
    console.log(`Rejoining room: ${roomId} for user: ${userId}`);

    // Check if we still have a pending disconnect for this user
    const pendingTimeout = this.disconnectTimeouts.get(userId);
    if (!pendingTimeout) {
      // If no timeout found, they might have been kicked already or never disconnected
      // We check if they are actually in the room in the DB
      const room = await this.getRoomUseCase.execute(roomId);
      const isParticipant = room?.participants?.some(
        (p) => p.userId === userId,
      );

      if (!isParticipant) {
        console.log(
          `Rejoin failed: User ${userId} no longer in room ${roomId}`,
        );
        return { status: 'expired' };
      }
    }

    // Clear the timeout - they are back!
    if (pendingTimeout) {
      clearTimeout(pendingTimeout);
      this.disconnectTimeouts.delete(userId);
      console.log(`Cleared disconnect timeout for rejoining user ${userId}`);
    }

    // Join new socket to the channel
    client.join(roomId);

    // Update maps
    this.clientRoomMap.set(client.id, { userId, roomId });
    this.userSocketMap.set(userId, client.id);

    // Get current state to catch them up - CHECK CACHE FIRST
    const cachedState = await this.roomCacheService.getRoomState(roomId);
    let syncState: any = null;

    if (cachedState) {
      syncState = cachedState;
    } else {
      const room = await this.getRoomUseCase.execute(roomId);
      syncState = room?.syncState;
    }

    if (syncState) {
      const currentServerTime = Date.now();
      const elapsed = (currentServerTime - Number(syncState.serverTime)) / 1000;
      const currentVideoTime =
        syncState.state === 'playing'
          ? syncState.videoTime + elapsed * syncState.playbackRate
          : syncState.videoTime;

      client.emit('timeline-sync', {
        state: syncState.state,
        videoTime: currentVideoTime,
        serverTime: currentServerTime,
        playbackRate: syncState.playbackRate,
      });
    }

    // Broadcast to room that the user has successfully rejoined
    // (Optional: fetch room to get fresh participant info if needed)
    const room = await this.getRoomUseCase.execute(roomId);
    const participant = room?.participants?.find((p) => p.userId === userId);
    if (participant) {
      resolveImageFieldsInTree(participant);
      this.server.to(roomId).emit('participant-joined', participant);
    }

    return { status: 'success' };
  }

  @SubscribeMessage('ping')
  handlePing(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { clientTime: number },
  ) {
    // Respond with server time for clock synchronization
    const serverTime = Date.now();
    client.emit('pong', { serverTime });
  }

  @SubscribeMessage('chatMessage')
  async handleChatMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: { roomId: string; userId: string; message: ChatMessageDto },
  ) {
    const { roomId, userId, message } = payload;
    await this.sendChatMessageUseCase.execute(userId, roomId, message);
  }

  @SubscribeMessage('changeEpisode')
  async handleChangeEpisode(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: {
      roomId: string;
      userId: string;
      currentEpisode: number;
      serverIndex: number;
    },
  ) {
    const { roomId, userId, currentEpisode, serverIndex } = payload;

    // Authorization check: Only OWNER or MODERATOR can change episode
    const room = await this.getRoomUseCase.execute(roomId);
    if (!room) return;

    const participant = room.participants?.find((p) => p.userId === userId);
    if (
      !participant ||
      (participant.role !== 'OWNER' && participant.role !== 'MODERATOR')
    ) {
      console.log(
        `Unauthorized change episode attempt by user ${userId} in room ${roomId}`,
      );
      return;
    }

    console.log(
      `[Gateway] Changing episode in room ${roomId} to EP: ${currentEpisode}, Server: ${serverIndex}`,
    );

    // Determine if we should preserve video time (e.g. only changing server on the same episode)
    let newVideoTime = 0;

    // CHECK CACHE FIRST
    const cachedState = await this.roomCacheService.getRoomState(roomId);
    const syncState = cachedState || room.syncState;

    if (room.currentEpisode === currentEpisode && syncState) {
      // Calculate current video time based on stored state
      const storedServerTime = Number(syncState.serverTime);
      const currentServerTime = Date.now();
      const elapsed = (currentServerTime - storedServerTime) / 1000; // seconds

      newVideoTime =
        syncState.state === 'playing'
          ? syncState.videoTime + elapsed * syncState.playbackRate
          : syncState.videoTime;

      console.log(
        `[Gateway] Preserving video time at ${newVideoTime}s for server switch.`,
      );
    }

    // Update repository (This is a significant change, so we hit DB)
    await this.roomRepository.updateEpisode(
      roomId,
      currentEpisode,
      serverIndex,
      newVideoTime,
    );

    // Update Cache to match the new episode start
    await this.roomCacheService.setRoomState(roomId, {
      state: 'paused',
      videoTime: newVideoTime,
      serverTime: Date.now(),
      playbackRate: 1.0,
      currentEpisode,
      serverIndex,
    });

    // Broadcast event to ALL users in the room
    this.server
      .to(roomId)
      .emit('episodeChanged', { currentEpisode, serverIndex });

    // Broadcast a paused timeline-sync to reset video times for everyone
    this.server.to(roomId).emit('timeline-sync', {
      state: 'paused',
      videoTime: newVideoTime,
      serverTime: Date.now(),
      playbackRate: 1.0,
    });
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
          // Calculate current video time based on stored state
          const storedServerTime = Number(syncState.serverTime);
          const currentServerTime = Date.now();
          const elapsed = (currentServerTime - storedServerTime) / 1000; // seconds

          // Calculate current video time if playing
          const currentVideoTime =
            syncState.state === 'playing'
              ? syncState.videoTime + elapsed * syncState.playbackRate
              : syncState.videoTime;

          // Broadcast current timeline state to all participants
          this.server.to(roomId).emit('timeline-sync', {
            state: syncState.state,
            videoTime: currentVideoTime,
            serverTime: currentServerTime,
            playbackRate: syncState.playbackRate,
          });
        }
      } catch (error) {
        console.error(`Error in heartbeat sync for room ${roomId}:`, error);
      }
    }, 10000); // Every 10 seconds

    this.heartbeatIntervals.set(roomId, interval);
    console.log(`Started heartbeat sync for room ${roomId}`);
  }

  /**
   * Stop heartbeat sync for a room
   */
  private stopHeartbeatSync(roomId: string) {
    const interval = this.heartbeatIntervals.get(roomId);
    if (interval) {
      clearInterval(interval);
      this.heartbeatIntervals.delete(roomId);
      console.log(`Stopped heartbeat sync for room ${roomId}`);
    }
  }

  /**
   * Cảm xúc bay (thả tim...) trong phòng. Chỉ phát lại cho những người còn lại, KHÔNG lưu database: người gửi tự
   * hiện ngay trên máy mình. Phòng và người gửi lấy từ `clientRoomMap` (đã xác thực lúc joinRoom), không tin payload.
   */
  @SubscribeMessage('reaction')
  handleReaction(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { emoji?: string },
  ) {
    const info = this.clientRoomMap.get(client.id);
    const emoji = payload?.emoji;
    if (!info || !emoji || !ALLOWED_REACTIONS.has(emoji)) return;

    // Chống spam: mỗi socket tối đa REACTION_LIMIT_PER_SECOND cảm xúc trong một giây.
    const now = Date.now();
    const bucket = this.reactionBuckets.get(client.id);
    if (!bucket || now - bucket.windowStart >= 1000) {
      this.reactionBuckets.set(client.id, { windowStart: now, count: 1 });
    } else if (++bucket.count > REACTION_LIMIT_PER_SECOND) {
      return;
    }

    client.to(info.roomId).emit('reaction', { userId: info.userId, emoji });
  }

  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: { roomId: string; userId: string; isTyping: boolean },
  ) {
    if (payload.roomId) {
      // Broadcast typing status to others in the room
      client.to(payload.roomId).emit('user-typing', {
        userId: payload.userId,
        isTyping: payload.isTyping,
      });
    }
  }
}
