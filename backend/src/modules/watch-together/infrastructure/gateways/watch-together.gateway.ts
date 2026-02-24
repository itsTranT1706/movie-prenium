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

// TODO: specialized AuthGuard for WS?
// For now, assuming client sends JWT in auth query or header, but typical NestJS usage
// requires a custom Guard or extracting use from socket manually.
// For simplicity, we'll skip AuthGuard implementation details here and assume we can get userId from handshake or payload.
// In a real app we'd use @UseGuards(WsJwtGuard) and @CurrentUser() decorator.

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

  constructor(
    private readonly joinRoomUseCase: JoinRoomUseCase,
    private readonly getRoomUseCase: GetRoomUseCase,
    private readonly syncPlaybackUseCase: SyncPlaybackUseCase,
    private readonly sendChatMessageUseCase: SendChatMessageUseCase,
    private readonly leaveRoomUseCase: LeaveRoomUseCase,
    @Inject(ROOM_REPOSITORY)
    private readonly roomRepository: IRoomRepository,
  ) {}

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
    // Basic auth check could happen here
  }

  async handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);

    // Handle user leaving room on disconnect
    const info = this.clientRoomMap.get(client.id);
    if (info) {
      console.log(
        `Auto-leaving room ${info.roomId} for user ${info.userId} due to disconnect`,
      );
      try {
        await this.leaveRoomUseCase.execute(info.userId, info.roomId);

        // Stop heartbeat if no more clients in room
        const roomSockets = await this.server.in(info.roomId).fetchSockets();
        if (roomSockets.length === 0) {
          this.stopHeartbeatSync(info.roomId);
        }
      } catch (error) {
        console.error('Error auto-leaving room on disconnect:', error);
      } finally {
        this.clientRoomMap.delete(client.id);
      }
    }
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
      // Join socket to room channel
      client.join(roomId);

      const result = await this.joinRoomUseCase.execute(
        userId,
        { roomId, password },
        client.id,
      );

      // Broadcast to other participants
      client.to(roomId).emit('participant-joined', result.participant);

      // Track connection in memory
      this.clientRoomMap.set(client.id, { userId, roomId });

      // Send initial timeline state to the joining user
      if (result.room.syncState) {
        // Calculate current video time based on stored state
        const storedServerTime = result.room.syncState.serverTime;
        const currentServerTime = Date.now();
        const elapsed = (currentServerTime - storedServerTime) / 1000; // seconds

        // Calculate current video time if playing
        const currentVideoTime =
          result.room.syncState.state === 'playing'
            ? result.room.syncState.videoTime +
              elapsed * result.room.syncState.playbackRate
            : result.room.syncState.videoTime;

        client.emit('timeline-sync', {
          state: result.room.syncState.state,
          videoTime: currentVideoTime,
          serverTime: currentServerTime,
          playbackRate: result.room.syncState.playbackRate,
        });
      }

      // Start heartbeat sync for this room if not already started
      this.startHeartbeatSync(roomId);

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
    await this.leaveRoomUseCase.execute(userId, roomId, isIntentionalClose);
    client.leave(roomId);
    this.clientRoomMap.delete(client.id);

    // Stop heartbeat if no more clients in room
    const roomSockets = await this.server.in(roomId).fetchSockets();
    if (roomSockets.length === 0) {
      this.stopHeartbeatSync(roomId);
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
    console.log('[Gateway] Received playbackControl:', {
      roomId,
      userId,
      control,
    });

    await this.syncPlaybackUseCase.execute(userId, roomId, control);

    // Check how many clients are in the room
    const socketsInRoom = await this.server.in(roomId).fetchSockets();
    console.log(
      '[Gateway] Sockets in room:',
      roomId,
      'count:',
      socketsInRoom.length,
      'ids:',
      socketsInRoom.map((s) => s.id),
    );

    // Broadcast timeline state to all participants (including sender)
    const timelineSync = {
      state: control.state,
      videoTime: control.videoTime,
      serverTime: Math.floor(control.serverTime), // Ensure integer for consistency
      playbackRate: control.playbackRate,
    };

    console.log(
      '[Gateway] Broadcasting timeline-sync to room:',
      roomId,
      timelineSync,
    );
    this.server.in(roomId).emit('timeline-sync', timelineSync);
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

  /**
   * Start heartbeat sync for a room
   * Broadcasts timeline state every 3 seconds
   */
  private startHeartbeatSync(roomId: string) {
    // Don't start if already running
    if (this.heartbeatIntervals.has(roomId)) {
      return;
    }

    const interval = setInterval(async () => {
      try {
        // Get current room state from database
        const room = await this.getRoomUseCase.execute(roomId);
        if (room && room.syncState) {
          // Calculate current video time based on stored state
          const storedServerTime = room.syncState.serverTime;
          const currentServerTime = Date.now();
          const elapsed = (currentServerTime - storedServerTime) / 1000; // seconds

          // Calculate current video time if playing
          const currentVideoTime =
            room.syncState.state === 'playing'
              ? room.syncState.videoTime + elapsed * room.syncState.playbackRate
              : room.syncState.videoTime;

          // Broadcast current timeline state to all participants
          this.server.to(roomId).emit('timeline-sync', {
            state: room.syncState.state,
            videoTime: currentVideoTime,
            serverTime: currentServerTime,
            playbackRate: room.syncState.playbackRate,
          });
        }
      } catch (error) {
        console.error(`Error in heartbeat sync for room ${roomId}:`, error);
      }
    }, 3000); // Every 3 seconds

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
    console.log('[Gateway] Received changeEpisode:', payload);

    try {
      // 1. Verify user is in room and is OWNER or MODERATOR
      const participant =
        await this.roomRepository.findParticipantByUserAndRoom(userId, roomId);
      if (
        !participant ||
        (participant.role !== 'OWNER' && participant.role !== 'MODERATOR')
      ) {
        console.warn(
          `[Gateway] Unauthorized episode change attempt by user ${userId} in room ${roomId}`,
        );
        client.emit('error', {
          message: 'Only room owner or moderators can change episodes.',
        });
        return;
      }

      // 2. Update DB with new episode and reset sync state
      await this.roomRepository.updateEpisode(
        roomId,
        currentEpisode,
        serverIndex,
      );

      // 3. Broadcast to all clients in the room (including sender)
      this.server.to(roomId).emit('episodeChanged', {
        currentEpisode,
        serverIndex,
      });

      console.log(
        `[Gateway] Episode changed in room ${roomId} to ${currentEpisode} (server: ${serverIndex})`,
      );
    } catch (error: any) {
      console.error(
        `[Gateway] Error changing episode in room ${roomId}:`,
        error,
      );
      client.emit('error', {
        message: error.message || 'Failed to change episode',
      });
    }
  }
}
