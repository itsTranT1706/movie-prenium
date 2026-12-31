import { Inject, Logger, OnModuleDestroy } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Interval } from '@nestjs/schedule';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { DefaultEventsMap, Namespace, Socket } from 'socket.io';
import { corsOrigins } from '@/config/app.config';
import { TOKEN_SERVICE, TokenServicePort } from '@/modules/auth/domain';
import { hasPremiumAccess } from '@/shared/domain';
import { SESSION_CHANGED, SessionChanged, SESSIONS, SessionsPort } from '@/shared/ports';
import { resolveImageFieldsInTree } from '@/shared/utils/image-path';
import { SlidingWindowLimiter } from '@/shared/infrastructure/rate-limit';
import {
  ChangeEpisodeUseCase,
  ChatEvent,
  CloseRoomUseCase,
  EpisodeEvent,
  JoinEvent,
  JoinRoomUseCase,
  LeaveEvent,
  PlaybackEvent,
  ReactionEvent,
  readEvent,
  RejoinEvent,
  RoomSeating,
  RoomTimelines,
  SendChatMessageUseCase,
  TypingEvent,
} from '../../application';
import {
  canControlPlayback,
  ROOM_CLOSED,
  RoomClosed,
  RoomError,
  RoomErrorReason,
  RoomParticipant,
  Timeline,
} from '../../domain';
import { toMember, toRoomView } from '../controllers/room.presenter';
import { RoomSeats, Seat } from './room-seats';

/** Time to reconnect before a person counts as gone. */
const HOLD_SEAT_MS = 15_000;
const HEARTBEAT_MS = 10_000;
const RECHECK_MS = 60_000;
/** SYNC and SEEK come in bursts. PLAY and PAUSE are single decisions: losing one would leave the room out of step. */
const BURST_GAP_MS = 200;

interface Login {
  userId: string;
  sessionId: string;
}
interface SocketData {
  /** Settles once the session was checked: to null for a stranger. Every event waits for it. */
  login: Promise<Login | null>;
}
type Client = Socket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, SocketData>;

/** The token from `io(url, { auth: { token } })`, or from an `Authorization: Bearer` header. */
function tokenOf({ auth, headers }: Client['handshake']): string | null {
  const { token } = auth as { token?: unknown };
  if (typeof token === 'string' && token.trim()) return token.trim();
  return /^Bearer\s+(\S+)$/i.exec(headers.authorization ?? '')?.[1] ?? null;
}

/**
 * The live side of watch-together rooms.
 *
 * Who is speaking comes from the token of the handshake and nothing else. A connection may act only in the room it was let
 * into, and only the owner or a moderator may move the video. The session is checked when connecting, when it changes and
 * once a minute, so a logout or a lost subscription ends the connection as well.
 */
@WebSocketGateway({
  namespace: '/watch-together',
  // For browsers; the app sends no Origin.
  cors: { origin: corsOrigins(), credentials: true },
  // Mobile connections die without a word; do not wait for TCP to notice.
  pingInterval: 20_000,
  pingTimeout: 20_000,
  maxHttpBufferSize: 100_000,
})
export class WatchTogetherGateway implements OnGatewayConnection, OnGatewayDisconnect, OnModuleDestroy {
  private readonly logger = new Logger(WatchTogetherGateway.name);
  private readonly seats = new RoomSeats(HOLD_SEAT_MS);
  // These only smooth traffic, so counting in this process is enough. Passwords are counted in RoomAccessService.
  private readonly commands = new SlidingWindowLimiter(20, 1000);
  private readonly bursts = new SlidingWindowLimiter(1, BURST_GAP_MS);
  private readonly chats = new SlidingWindowLimiter(5, 5000);
  private readonly reactions = new SlidingWindowLimiter(10, 1000);

  @WebSocketServer() private readonly server: Namespace<
    DefaultEventsMap,
    DefaultEventsMap,
    DefaultEventsMap,
    SocketData
  >;

  constructor(
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenServicePort,
    @Inject(SESSIONS) private readonly sessions: SessionsPort,
    private readonly timelines: RoomTimelines,
    private readonly seating: RoomSeating,
    private readonly joinRoom: JoinRoomUseCase,
    private readonly closeRoom: CloseRoomUseCase,
    private readonly changeRoomEpisode: ChangeEpisodeUseCase,
    private readonly sendMessage: SendChatMessageUseCase,
  ) {}

  // ---------------------------------------------------------------- connection

  handleConnection(client: Client): void {
    // Assigned before anything is awaited: Socket.IO delivers events without waiting for this method.
    client.data.login = this.authenticate(client).catch((error: Error) => {
      this.logger.error('Could not check a session', error.stack);
      return null;
    });
    void client.data.login.then((login) => {
      if (!login) this.expel(client, 'UNAUTHORIZED');
    });
  }

  handleDisconnect(client: Client): void {
    this.seats.hold(client.id, (seat) => {
      this.unseat(seat, seat.socketId).catch((error: Error) => this.logger.error('Could not free a seat', error.stack));
    });
  }

  onModuleDestroy(): void {
    this.seats.clear();
  }

  private async authenticate(client: Client): Promise<Login | null> {
    const token = tokenOf(client.handshake);
    const payload = token ? this.tokens.verifyAccessToken(token) : null;
    // A signature outlives a logout. Whether the session still stands, and is PRO, is for Redis to say.
    const user = payload && (await this.sessions.find(payload.sessionId));
    return user && hasPremiumAccess(user) ? { userId: user.userId, sessionId: user.sessionId } : null;
  }

  @OnEvent(SESSION_CHANGED, { async: true })
  onSessionChanged({ userId }: SessionChanged): Promise<void> {
    return this.recheckSessions(userId);
  }

  /** Also finds sessions that ended on another server, whose event does not reach this one. */
  @Interval(RECHECK_MS)
  async recheckSessions(onlyUserId?: string): Promise<void> {
    await Promise.all(
      [...this.server.sockets.values()].map(async (client) => {
        const login = await client.data.login;
        if (!login || (onlyUserId && login.userId !== onlyUserId)) return;
        try {
          const user = await this.sessions.follow(login.sessionId);
          if (user && hasPremiumAccess(user)) login.sessionId = user.sessionId;
          else this.expel(client, 'SESSION_ENDED');
        } catch (error) {
          // Redis is away. These people were checked before; do not empty every room over it.
          this.logger.warn(`Could not recheck a session: ${(error as Error).message}`);
        }
      }),
    );
  }

  private expel(client: Client, reason: RoomErrorReason): void {
    client.emit('error', new RoomError(reason).toEvent());
    client.disconnect(true);
  }

  // ---------------------------------------------------------------- coming and going

  @SubscribeMessage('joinRoom')
  async join(@ConnectedSocket() client: Client, @MessageBody() payload: unknown) {
    const login = await client.data.login;
    if (!login) return;
    try {
      const event = readEvent(JoinEvent, payload);
      if (!event) throw new RoomError('INVALID');
      const { room, participant, ...rest } = await this.joinRoom.execute(
        event.roomId,
        login.userId,
        client.id,
        event.password,
      );
      await this.moveIn(client, participant);

      const timeline = await this.timelines.current(room.id);
      if (timeline) client.emit('timeline-sync', timeline);
      this.announce(participant);
      const data = {
        ...rest,
        participant: toMember(participant),
        room: toRoomView(room),
        syncState: timeline ?? room.syncState,
      };
      resolveImageFieldsInTree(data);
      return { event: 'joinedRoom', data };
    } catch (error) {
      const refusal = error instanceof RoomError ? error : new RoomError('FAILED');
      if (refusal !== error) this.logger.error('joinRoom failed', (error as Error).stack);
      client.emit('error', refusal.toEvent());
    }
  }

  /** After a dropped connection: back to the same seat, without the password. */
  @SubscribeMessage('rejoinRoom')
  async rejoin(@ConnectedSocket() client: Client, @MessageBody() payload: unknown) {
    const login = await client.data.login;
    const event = readEvent(RejoinEvent, payload);
    const participant = login && event && (await this.seating.resume(event.roomId, login.userId, client.id));
    if (!participant) return { status: 'expired' };
    await this.moveIn(client, participant);
    const [timeline, playing] = await Promise.all([
      this.timelines.current(participant.roomId),
      this.seating.playing(participant.roomId),
    ]);
    if (timeline) client.emit('timeline-sync', timeline);
    this.announce(participant);
    return { status: 'success', syncState: timeline, ...playing };
  }

  @SubscribeMessage('leaveRoom')
  async leave(@ConnectedSocket() client: Client, @MessageBody() payload: unknown) {
    const event = readEvent(LeaveEvent, payload);
    const seat = event && (await this.seatOf(client, event.roomId));
    if (!seat) return;
    if (event.isIntentionalClose && seat.role === 'OWNER') {
      await this.closeRoom.execute(seat.roomId, seat.userId);
    } else {
      this.seats.release(seat);
      await client.leave(seat.roomId);
      await this.unseat(seat);
    }
    return { event: 'leftRoom' };
  }

  @OnEvent(ROOM_CLOSED)
  async onRoomClosed({ roomId }: RoomClosed): Promise<void> {
    this.server.to(roomId).emit('room-closed');
    for (const client of this.server.sockets.values()) {
      const seat = this.seats.of(client.id, roomId);
      if (!seat) continue;
      this.seats.release(seat);
      await client.leave(roomId);
    }
    await this.timelines.park(roomId);
  }

  private async moveIn(client: Client, participant: RoomParticipant): Promise<void> {
    const before = this.seats.of(client.id);
    if (before && before.roomId !== participant.roomId) {
      this.seats.release(before);
      await client.leave(before.roomId);
      await this.unseat(before);
    }
    const { userId, roomId, role } = participant;
    this.seats.take({ socketId: client.id, userId, roomId, role });
    await client.join(roomId);
  }

  /** With [heldBy] nothing happens if the person sits there through another connection by now, maybe on another server. */
  private async unseat({ roomId, userId }: Seat, heldBy?: string): Promise<void> {
    if (await this.seating.leave(roomId, userId, heldBy)) this.server.to(roomId).emit('participant-left', userId);
    if (!this.seats.rooms().has(roomId)) await this.timelines.park(roomId);
  }

  private announce(participant: RoomParticipant): void {
    const member = toMember(participant);
    resolveImageFieldsInTree(member);
    this.server.to(participant.roomId).emit('participant-joined', member);
  }

  // ---------------------------------------------------------------- the video

  @SubscribeMessage('playbackControl')
  async control(@ConnectedSocket() client: Client, @MessageBody() payload: unknown): Promise<void> {
    const event = readEvent(PlaybackEvent, payload);
    const seat = event && (await this.seatOf(client, event.roomId));
    if (!seat || !canControlPlayback(seat.role) || !this.commands.allow(seat.userId)) return;
    const { action, state, videoTime, playbackRate } = event.control;
    if ((action === 'SYNC' || action === 'SEEK') && !this.bursts.allow(`${seat.roomId}:${action}`)) return;

    // Stamped with our clock. Receivers measure from it, so one sent by a client must never reach them.
    const timeline: Timeline = { state, videoTime, playbackRate, serverTime: Date.now() };
    this.timelines.set(seat.roomId, timeline);
    client.to(seat.roomId).emit('timeline-sync', timeline);
  }

  @SubscribeMessage('changeEpisode')
  async changeEpisode(@ConnectedSocket() client: Client, @MessageBody() payload: unknown): Promise<void> {
    const event = readEvent(EpisodeEvent, payload);
    const seat = event && (await this.seatOf(client, event.roomId));
    if (!seat || !this.commands.allow(seat.userId)) return;
    const { roomId, currentEpisode, serverIndex } = event;
    const timeline = await this.changeRoomEpisode.execute(seat.userId, event);
    if (!timeline) return;
    this.server.to(roomId).emit('episodeChanged', { currentEpisode, serverIndex });
    this.server.to(roomId).emit('timeline-sync', timeline);
  }

  /** Catches whoever missed a command. */
  @Interval(HEARTBEAT_MS)
  async heartbeat(): Promise<void> {
    for (const roomId of this.seats.rooms()) {
      try {
        const timeline = await this.timelines.current(roomId);
        if (timeline) this.server.to(roomId).emit('timeline-sync', timeline);
      } catch (error) {
        this.logger.warn(`No heartbeat for room ${roomId}: ${(error as Error).message}`);
      }
    }
  }

  /** Lets a client measure how far its clock is from ours. */
  @SubscribeMessage('ping')
  ping(@ConnectedSocket() client: Client): void {
    client.emit('pong', { serverTime: Date.now() });
  }

  // ---------------------------------------------------------------- the people

  @SubscribeMessage('chatMessage')
  async chat(@ConnectedSocket() client: Client, @MessageBody() payload: unknown): Promise<void> {
    const event = readEvent(ChatEvent, payload);
    const seat = event && (await this.seatOf(client, event.roomId));
    const text = event?.message.content.trim();
    if (!seat || !text) return;
    if (!this.chats.allow(seat.userId)) {
      client.emit('error', new RoomError('TOO_FAST').toEvent());
      return;
    }
    const message = await this.sendMessage.execute(seat.roomId, seat.userId, text);
    resolveImageFieldsInTree(message);
    this.server.to(seat.roomId).emit('chat-message', message);
  }

  /** Passed on and not stored. The sender draws its own. */
  @SubscribeMessage('reaction')
  async react(@ConnectedSocket() client: Client, @MessageBody() payload: unknown): Promise<void> {
    const event = readEvent(ReactionEvent, payload);
    const seat = event && (await this.seatOf(client, event.roomId));
    if (!seat || !this.reactions.allow(seat.userId)) return;
    client.to(seat.roomId).emit('reaction', { userId: seat.userId, emoji: event.emoji });
  }

  @SubscribeMessage('typing')
  async typing(@ConnectedSocket() client: Client, @MessageBody() payload: unknown): Promise<void> {
    const event = readEvent(TypingEvent, payload);
    const seat = event && (await this.seatOf(client, event.roomId));
    if (!seat || !this.reactions.allow(`typing:${seat.userId}`)) return;
    client.to(seat.roomId).emit('user-typing', { userId: seat.userId, isTyping: event.isTyping === true });
  }

  /** The seat of a connection in the room it names; nothing for a room it was not let into. */
  private async seatOf(client: Client, roomId: string): Promise<Seat | undefined> {
    return (await client.data.login) ? this.seats.of(client.id, roomId) : undefined;
  }
}
