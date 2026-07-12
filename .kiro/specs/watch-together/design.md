# Design Document: Watch Together

## Overview

The Watch Together feature enables synchronized movie watching experiences with real-time video communication and chat. The system follows a hexagonal architecture pattern with clear separation between domain logic, application use cases, and infrastructure adapters. The backend uses NestJS with Prisma ORM for persistence, while the frontend uses Next.js with React. Real-time communication is powered by Agora SDK for video/audio and WebSocket (Socket.IO) for synchronization and chat.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Frontend (Next.js)"
        UI[Cinema UI Components]
        WS_CLIENT[Socket.IO Client]
        AGORA_CLIENT[Agora SDK Client]
        SYNC_ENGINE[Timeline Sync Engine]
        CLOCK_SYNC[Clock Sync Module]
    end

    subgraph "Backend (NestJS)"
        GATEWAY[WebSocket Gateway]
        ROOM_MODULE[Room Module]
        AGORA_SERVICE[Agora Token Service]
        TIMELINE_SERVICE[Authoritative Timeline Service]
    end

    subgraph "External Services"
        AGORA_CLOUD[Agora Cloud]
        DB[(PostgreSQL)]
    end

    UI --> SYNC_ENGINE
    SYNC_ENGINE --> WS_CLIENT
    SYNC_ENGINE --> CLOCK_SYNC
    UI --> AGORA_CLIENT
    WS_CLIENT <--> GATEWAY
    GATEWAY --> ROOM_MODULE
    GATEWAY --> TIMELINE_SERVICE
    ROOM_MODULE --> DB
    ROOM_MODULE --> AGORA_SERVICE
    AGORA_CLIENT <--> AGORA_CLOUD
    AGORA_SERVICE --> AGORA_CLOUD
```

### Authoritative Timeline Synchronization

The Watch Together system uses an **authoritative timeline** approach for video synchronization, not event-based synchronization. This is critical for smooth, drift-free playback across all participants.

#### Core Principles

1. **Single Source of Truth**: The server (or host) maintains the authoritative timeline state
2. **Timeline State**: Contains `state`, `videoTime`, `serverTime`, and `playbackRate`
3. **Client Calculation**: Clients calculate expected video time based on elapsed time
4. **Drift Correction**: Gradual correction using playback rate adjustment
5. **Heartbeat Sync**: Regular state broadcasts every 3 seconds, not just on user actions
6. **Clock Synchronization**: Measure and correct for clock offset between client and server

#### Timeline State Structure

```typescript
interface TimelineState {
  state: "playing" | "paused";
  videoTime: number; // Video position when state was set
  serverTime: number; // Server timestamp (ms since epoch)
  playbackRate: number; // Current playback rate (1.0 = normal)
}
```

#### Client-Side Timeline Calculation

```typescript
// Calculate expected video time
const now = Date.now() + clockOffset; // Corrected client time
const elapsed = (now - serverTime) / 1000; // Seconds elapsed

const expectedTime =
  state === "playing" ? videoTime + elapsed * playbackRate : videoTime;
```

#### Drift Correction Algorithm

```typescript
const drift = video.currentTime - expectedTime;

if (Math.abs(drift) > 0.5) {
  // Hard seek for large drift (>500ms)
  video.currentTime = expectedTime;
} else if (drift > 0.1) {
  // Client is ahead, slow down
  video.playbackRate = 0.95;
} else if (drift < -0.1) {
  // Client is behind, speed up
  video.playbackRate = 1.05;
} else {
  // Within tolerance, normal speed
  video.playbackRate = 1.0;
}
```

#### Clock Synchronization

```typescript
// On join, measure clock offset
Client → PING → Server
Server → PONG(serverTime) → Client

const rtt = Date.now() - pingTime;
const clockOffset = serverTime - Date.now() + (rtt / 2);

// Use corrected time for all calculations
const correctedNow = Date.now() + clockOffset;
```

#### WebSocket Message Types

- `JOIN`: Join room and receive initial state
- `SYNC`: Heartbeat sync (every 3 seconds)
- `CONTROL`: User-initiated play/pause/seek
- `PING`/`PONG`: Clock synchronization

#### Why This Approach?

- **No Jitter**: Gradual playback rate adjustment instead of constant seeking
- **Accurate**: Clock synchronization accounts for network latency
- **Resilient**: Heartbeat sync recovers from missed messages
- **Smooth**: Drift correction is imperceptible to users
- **Scalable**: Server only broadcasts state, clients do the math

### Module Structure (Backend)

Following the existing pattern, the watch-together module will be organized as:

```
backend/src/modules/watch-together/
├── domain/
│   ├── entities/
│   │   ├── room.entity.ts
│   │   ├── participant.entity.ts
│   │   └── room-message.entity.ts
│   ├── ports/
│   │   ├── room.repository.port.ts
│   │   ├── agora-token.service.port.ts
│   │   └── room-sync.service.port.ts
│   └── index.ts
├── application/
│   ├── dto/
│   │   ├── create-room.dto.ts
│   │   ├── join-room.dto.ts
│   │   ├── playback-control.dto.ts
│   │   └── chat-message.dto.ts
│   ├── use-cases/
│   │   ├── create-room.use-case.ts
│   │   ├── join-room.use-case.ts
│   │   ├── leave-room.use-case.ts
│   │   ├── sync-playback.use-case.ts
│   │   ├── manage-participant.use-case.ts
│   │   └── send-chat-message.use-case.ts
│   └── index.ts
└── infrastructure/
    ├── adapters/
    │   ├── prisma-room.repository.ts
    │   ├── agora-token.service.ts
    │   └── socket-room-sync.service.ts
    ├── gateways/
    │   └── watch-together.gateway.ts
    ├── controllers/
    │   └── room.controller.ts
    └── watch-together.module.ts
```

## Components and Interfaces

### Domain Entities

#### Room Entity

```typescript
export interface Room {
  id: string;
  ownerId: string;
  movieId: string;
  title: string;
  visibility: RoomVisibility;
  password?: string;
  maxParticipants: number;
  currentParticipants: number;
  status: RoomStatus;
  syncState: SyncState;
  agoraChannelName: string;
  createdAt: Date;
  updatedAt: Date;
}

export enum RoomVisibility {
  PUBLIC = "PUBLIC",
  PRIVATE = "PRIVATE",
}

export enum RoomStatus {
  WAITING = "WAITING",
  ACTIVE = "ACTIVE",
  PAUSED = "PAUSED",
  ENDED = "ENDED",
}

export interface SyncState {
  state: "playing" | "paused";
  videoTime: number; // currentTime at the moment of broadcast
  serverTime: number; // server timestamp (milliseconds since epoch)
  playbackRate: number; // current playback rate (1.0 = normal)
  lastUpdateBy?: string; // userId who triggered the update
}

export interface CreateRoomData {
  ownerId: string;
  movieId: string;
  title: string;
  visibility: RoomVisibility;
  password?: string;
  maxParticipants?: number;
}
```

#### Participant Entity

```typescript
export interface Participant {
  id: string;
  userId: string;
  roomId: string;
  role: ParticipantRole;
  isVideoEnabled: boolean;
  isAudioEnabled: boolean;
  socketId: string;
  agoraUid: number;
  joinedAt: Date;
}

export enum ParticipantRole {
  OWNER = "OWNER",
  MODERATOR = "MODERATOR",
  VIEWER = "VIEWER",
}

export interface CreateParticipantData {
  userId: string;
  roomId: string;
  role: ParticipantRole;
  socketId: string;
}
```

#### RoomMessage Entity

```typescript
export interface RoomMessage {
  id: string;
  roomId: string;
  userId: string;
  content: string;
  type: MessageType;
  createdAt: Date;
}

export enum MessageType {
  TEXT = "TEXT",
  EMOJI = "EMOJI",
  SYSTEM = "SYSTEM",
}

export interface CreateMessageData {
  roomId: string;
  userId: string;
  content: string;
  type: MessageType;
}
```

### Domain Ports

#### Room Repository Port

```typescript
export interface IRoomRepository {
  // Room operations
  create(data: CreateRoomData): Promise<Room>;
  findById(id: string): Promise<Room | null>;
  findPublicRooms(limit: number, offset: number): Promise<Room[]>;
  findByOwnerId(ownerId: string): Promise<Room[]>;
  update(id: string, data: Partial<Room>): Promise<Room>;
  delete(id: string): Promise<void>;
  updateSyncState(roomId: string, syncState: SyncState): Promise<void>;

  // Participant operations
  addParticipant(data: CreateParticipantData): Promise<Participant>;
  removeParticipant(participantId: string): Promise<void>;
  findParticipantsByRoomId(roomId: string): Promise<Participant[]>;
  findParticipantByUserAndRoom(
    userId: string,
    roomId: string,
  ): Promise<Participant | null>;
  updateParticipantRole(
    participantId: string,
    role: ParticipantRole,
  ): Promise<Participant>;
  updateParticipantMedia(
    participantId: string,
    isVideoEnabled: boolean,
    isAudioEnabled: boolean,
  ): Promise<Participant>;

  // Message operations
  createMessage(data: CreateMessageData): Promise<RoomMessage>;
  findMessagesByRoomId(roomId: string, limit: number): Promise<RoomMessage[]>;
  deleteMessage(messageId: string): Promise<void>;

  // Cleanup operations
  findInactiveRooms(minutesInactive: number): Promise<Room[]>;
  incrementParticipantCount(roomId: string): Promise<void>;
  decrementParticipantCount(roomId: string): Promise<void>;
}

export const ROOM_REPOSITORY = Symbol("ROOM_REPOSITORY");
```

#### Agora Token Service Port

```typescript
export interface IAgoraTokenService {
  generateRtcToken(
    channelName: string,
    uid: number,
    role: AgoraRole,
  ): Promise<string>;
  generateRtmToken(userId: string): Promise<string>;
  validateToken(token: string): Promise<boolean>;
}

export enum AgoraRole {
  PUBLISHER = 1,
  SUBSCRIBER = 2,
}

export const AGORA_TOKEN_SERVICE = Symbol("AGORA_TOKEN_SERVICE");
```

#### Room Sync Service Port

```typescript
export interface IRoomSyncService {
  broadcastPlaybackControl(
    roomId: string,
    control: PlaybackControl,
  ): Promise<void>;
  broadcastParticipantJoined(
    roomId: string,
    participant: Participant,
  ): Promise<void>;
  broadcastParticipantLeft(
    roomId: string,
    participantId: string,
  ): Promise<void>;
  broadcastChatMessage(roomId: string, message: RoomMessage): Promise<void>;
  broadcastRoomClosed(roomId: string): Promise<void>;
}

export interface PlaybackControl {
  action: PlaybackAction;
  state: "playing" | "paused";
  videoTime: number;
  serverTime: number;
  playbackRate: number;
}

export enum PlaybackAction {
  PLAY = "PLAY",
  PAUSE = "PAUSE",
  SEEK = "SEEK",
  SYNC = "SYNC", // Heartbeat sync
}

export const ROOM_SYNC_SERVICE = Symbol("ROOM_SYNC_SERVICE");
```

### Application Layer

#### Use Cases

**CreateRoomUseCase**

```typescript
export class CreateRoomUseCase {
  constructor(
    @Inject(ROOM_REPOSITORY) private roomRepository: IRoomRepository,
    @Inject(AGORA_TOKEN_SERVICE) private agoraService: IAgoraTokenService,
  ) {}

  async execute(data: CreateRoomData): Promise<Result<Room>> {
    // Validate movie exists
    // Generate unique Agora channel name
    // Create room in database
    // Return room with initial state
  }
}
```

**JoinRoomUseCase**

```typescript
export class JoinRoomUseCase {
  constructor(
    @Inject(ROOM_REPOSITORY) private roomRepository: IRoomRepository,
    @Inject(AGORA_TOKEN_SERVICE) private agoraService: IAgoraTokenService,
  ) {}

  async execute(
    userId: string,
    roomId: string,
    password?: string,
  ): Promise<Result<JoinRoomResponse>> {
    // Validate room exists and is not full
    // Check password for private rooms
    // Generate Agora UID and token
    // Add participant to room
    // Return room state, sync state, and Agora credentials
  }
}

export interface JoinRoomResponse {
  room: Room;
  participant: Participant;
  agoraToken: string;
  agoraUid: number;
  syncState: SyncState;
}
```

**SyncPlaybackUseCase**

```typescript
export class SyncPlaybackUseCase {
  constructor(
    @Inject(ROOM_REPOSITORY) private roomRepository: IRoomRepository,
    @Inject(ROOM_SYNC_SERVICE) private syncService: IRoomSyncService,
  ) {}

  async execute(
    roomId: string,
    userId: string,
    control: PlaybackControl,
  ): Promise<Result<void>> {
    // Validate user is owner or moderator
    // Update room sync state
    // Broadcast control to all participants
  }
}
```

### Infrastructure Layer

#### Prisma Schema Extensions

```prisma
model WatchTogetherRoom {
  id                 String              @id @default(uuid())
  ownerId            String
  movieId            String
  title              String
  visibility         RoomVisibility
  password           String?
  maxParticipants    Int                 @default(16)
  currentParticipants Int                @default(0)
  status             RoomStatus          @default(WAITING)
  syncState          String              @default("paused")  // 'playing' | 'paused'
  videoTime          Float               @default(0)
  serverTime         BigInt              @default(0)
  playbackRate       Float               @default(1.0)
  agoraChannelName   String              @unique
  createdAt          DateTime            @default(now())
  updatedAt          DateTime            @updatedAt
  participants       WatchTogetherParticipant[]
  messages           WatchTogetherMessage[]
  owner              User                @relation(fields: [ownerId], references: [id], onDelete: Cascade)

  @@index([visibility, status])
  @@index([ownerId])
  @@map("watch_together_rooms")
}

model WatchTogetherParticipant {
  id              String                @id @default(uuid())
  userId          String
  roomId          String
  role            ParticipantRole       @default(VIEWER)
  isVideoEnabled  Boolean               @default(true)
  isAudioEnabled  Boolean               @default(true)
  socketId        String
  agoraUid        Int
  joinedAt        DateTime              @default(now())
  user            User                  @relation(fields: [userId], references: [id], onDelete: Cascade)
  room            WatchTogetherRoom     @relation(fields: [roomId], references: [id], onDelete: Cascade)

  @@unique([userId, roomId])
  @@index([roomId])
  @@map("watch_together_participants")
}

model WatchTogetherMessage {
  id        String            @id @default(uuid())
  roomId    String
  userId    String
  content   String
  type      MessageType       @default(TEXT)
  createdAt DateTime          @default(now())
  user      User              @relation(fields: [userId], references: [id], onDelete: Cascade)
  room      WatchTogetherRoom @relation(fields: [roomId], references: [id], onDelete: Cascade)

  @@index([roomId, createdAt])
  @@map("watch_together_messages")
}

enum RoomVisibility {
  PUBLIC
  PRIVATE
}

enum RoomStatus {
  WAITING
  ACTIVE
  PAUSED
  ENDED
}

enum ParticipantRole {
  OWNER
  MODERATOR
  VIEWER
}

enum MessageType {
  TEXT
  EMOJI
  SYSTEM
}
```

#### WebSocket Gateway

```typescript
@WebSocketGateway({
  namespace: "/watch-together",
  cors: { origin: "*" },
})
export class WatchTogetherGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  constructor(
    private joinRoomUseCase: JoinRoomUseCase,
    private leaveRoomUseCase: LeaveRoomUseCase,
    private syncPlaybackUseCase: SyncPlaybackUseCase,
    private sendChatMessageUseCase: SendChatMessageUseCase,
  ) {}

  async handleConnection(client: Socket) {
    // Authenticate user from JWT token
    // Store socket connection
  }

  async handleDisconnect(client: Socket) {
    // Remove participant from all rooms
    // Notify other participants
  }

  @SubscribeMessage("join-room")
  async handleJoinRoom(client: Socket, payload: JoinRoomDto) {
    // Execute join room use case
    // Join socket room
    // Broadcast participant joined
    // Return room state and Agora credentials
  }

  @SubscribeMessage("playback-control")
  async handlePlaybackControl(client: Socket, payload: PlaybackControlDto) {
    // Execute sync playback use case
    // Broadcast to room
  }

  @SubscribeMessage("chat-message")
  async handleChatMessage(client: Socket, payload: ChatMessageDto) {
    // Execute send message use case
    // Broadcast to room
  }

  @SubscribeMessage("toggle-media")
  async handleToggleMedia(client: Socket, payload: ToggleMediaDto) {
    // Update participant media state
    // Broadcast to room
  }
}
```

### Frontend Architecture

#### Components Structure

```
frontend/src/features/watch-together/
├── api/
│   ├── room.service.ts
│   └── index.ts
├── components/
│   ├── room-list.tsx
│   ├── create-room-dialog.tsx
│   ├── cinema-player.tsx
│   ├── video-grid.tsx
│   ├── chat-panel.tsx
│   ├── participant-list.tsx
│   └── playback-controls.tsx
├── hooks/
│   ├── use-watch-together.ts
│   ├── use-agora-rtc.ts
│   ├── use-room-socket.ts
│   ├── use-timeline-sync.ts      // NEW: Timeline synchronization
│   └── use-clock-sync.ts         // NEW: Clock synchronization
├── lib/
│   ├── timeline-calculator.ts    // NEW: Timeline math utilities
│   └── drift-corrector.ts        // NEW: Drift correction logic
└── index.ts
```

#### Key Frontend Hooks

**useClockSync**

```typescript
export function useClockSync(socket: Socket | null) {
  const [clockOffset, setClockOffset] = useState(0);
  const [isSync, setIsSync] = useState(false);

  useEffect(() => {
    if (!socket) return;

    // Initial clock sync on connect
    const syncClock = async () => {
      const pingTime = Date.now();
      socket.emit("ping", { clientTime: pingTime });

      socket.once("pong", ({ serverTime }: { serverTime: number }) => {
        const rtt = Date.now() - pingTime;
        const offset = serverTime - Date.now() + rtt / 2;
        setClockOffset(offset);
        setIsSync(true);
      });
    };

    syncClock();

    // Re-sync every 60 seconds
    const interval = setInterval(syncClock, 60000);

    return () => clearInterval(interval);
  }, [socket]);

  const getCorrectedTime = useCallback(() => {
    return Date.now() + clockOffset;
  }, [clockOffset]);

  return { clockOffset, isSync, getCorrectedTime };
}
```

**useTimelineSync**

```typescript
export function useTimelineSync(
  videoElement: HTMLVideoElement | null,
  timelineState: TimelineState | null,
  getCorrectedTime: () => number,
) {
  const [drift, setDrift] = useState(0);

  useEffect(() => {
    if (!videoElement || !timelineState) return;

    const syncInterval = setInterval(() => {
      // Calculate expected time
      const now = getCorrectedTime();
      const elapsed = (now - timelineState.serverTime) / 1000;
      const expectedTime =
        timelineState.state === "playing"
          ? timelineState.videoTime + elapsed * timelineState.playbackRate
          : timelineState.videoTime;

      // Calculate drift
      const currentDrift = videoElement.currentTime - expectedTime;
      setDrift(currentDrift);

      // Apply drift correction
      if (Math.abs(currentDrift) > 0.5) {
        // Hard seek for large drift
        console.log(`Hard seek: drift=${currentDrift.toFixed(3)}s`);
        videoElement.currentTime = expectedTime;
      } else if (currentDrift > 0.1) {
        // Client ahead, slow down
        videoElement.playbackRate = 0.95;
      } else if (currentDrift < -0.1) {
        // Client behind, speed up
        videoElement.playbackRate = 1.05;
      } else {
        // Within tolerance
        videoElement.playbackRate = 1.0;
      }

      // Sync play/pause state
      if (timelineState.state === "playing" && videoElement.paused) {
        videoElement.play().catch(console.error);
      } else if (timelineState.state === "paused" && !videoElement.paused) {
        videoElement.pause();
      }
    }, 200); // Check every 200ms

    return () => clearInterval(syncInterval);
  }, [videoElement, timelineState, getCorrectedTime]);

  return { drift };
}
```

**useWatchTogether**

```typescript
export function useWatchTogether(roomId: string) {
  const { socket, isConnected } = useRoomSocket(roomId);
  const { localTracks, remoteTracks, joinChannel, leaveChannel } =
    useAgoraRTC();
  const { clockOffset, isSync, getCorrectedTime } = useClockSync(socket);
  const [timelineState, setTimelineState] = useState<TimelineState | null>(
    null,
  );
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Use timeline sync hook
  const { drift } = useTimelineSync(
    videoRef.current,
    timelineState,
    getCorrectedTime,
  );

  // Socket event handlers
  useEffect(() => {
    if (!socket) return;

    // Handle timeline sync (heartbeat + control)
    socket.on("timeline-sync", (state: TimelineState) => {
      console.log("Received timeline sync:", state);
      setTimelineState(state);
    });

    socket.on("participant-joined", handleParticipantJoined);
    socket.on("participant-left", handleParticipantLeft);
    socket.on("chat-message", handleChatMessage);

    return () => {
      socket.off("timeline-sync");
      socket.off("participant-joined");
      socket.off("participant-left");
      socket.off("chat-message");
    };
  }, [socket]);

  const sendPlaybackControl = (action: PlaybackAction, videoTime: number) => {
    if (!socket || !videoRef.current) return;

    const control: PlaybackControl = {
      action,
      state: action === "PAUSE" ? "paused" : "playing",
      videoTime,
      serverTime: getCorrectedTime(),
      playbackRate: 1.0,
    };

    socket.emit("playback-control", control);
  };

  const sendChatMessage = (content: string) => {
    socket?.emit("chat-message", { content });
  };

  return {
    timelineState,
    participants,
    messages,
    drift,
    clockOffset,
    isSync,
    sendPlaybackControl,
    sendChatMessage,
    localTracks,
    remoteTracks,
    videoRef,
  };
}
```

## Data Models

### Database Schema

The Prisma schema extensions above define three main tables:

1. **watch_together_rooms**: Stores room metadata and sync state
2. **watch_together_participants**: Tracks active participants and their media states
3. **watch_together_messages**: Persists chat messages for room history

### WebSocket Events

**Client → Server**

- `join-room`: Join a watch together room
- `leave-room`: Leave the current room
- `playback-control`: Send play/pause/seek command with timeline state
- `chat-message`: Send a chat message
- `toggle-media`: Toggle video/audio on/off
- `promote-participant`: Promote user to moderator (owner only)
- `kick-participant`: Remove user from room (owner/moderator only)
- `ping`: Clock synchronization ping with client timestamp

**Server → Client**

- `room-state`: Initial room state on join (includes timeline state)
- `timeline-sync`: Broadcast timeline state (heartbeat every 3s + on control)
- `participant-joined`: New participant joined
- `participant-left`: Participant left
- `chat-message`: New chat message
- `media-toggled`: Participant toggled media
- `room-closed`: Room was closed by owner
- `pong`: Clock synchronization response with server timestamp
- `error`: Error occurred

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: Room Creation Uniqueness

_For any_ room creation request, the generated room ID and Agora channel name should be unique across all existing rooms.
**Validates: Requirements 1.1, 1.6**

### Property 2: Private Room Access Control

_For any_ private room and any user without valid credentials (invitation link or correct password), the join attempt should be rejected.
**Validates: Requirements 2.3, 2.4, 12.3**

### Property 3: Timeline State Broadcast

_For any_ timeline state update (play/pause/seek) issued by an owner or moderator, all participants in the room should receive the complete timeline state (state, videoTime, serverTime, playbackRate) within 500 milliseconds.
**Validates: Requirements 4.2, 4.3**

### Property 4: Heartbeat Sync Frequency

_For any_ active room with state 'playing', the server should broadcast timeline sync messages at intervals of 3 seconds (±500ms tolerance).
**Validates: Requirements 4.3**

### Property 5: Clock Offset Measurement

_For any_ participant joining a room, the clock offset between client and server should be measured using ping-pong mechanism and stored for timeline calculations.
**Validates: Requirements 13.1, 13.2, 13.5**

### Property 6: Drift Correction Thresholds

_For any_ video player state, when drift exceeds 500ms, a hard seek should occur; when drift is 100-500ms, playback rate should adjust; when drift is <100ms, playback rate should be 1.0.
**Validates: Requirements 4.6, 4.7, 4.8**

### Property 7: Participant Count Consistency

_For any_ room, the currentParticipants count should always equal the number of active participant records for that room.
**Validates: Requirements 1.6, 2.6, 3.6**

### Property 8: Role-Based Playback Control

_For any_ participant with role VIEWER, attempts to send playback control commands should be rejected.
**Validates: Requirements 4.5**

### Property 9: Maximum Capacity Enforcement

_For any_ room at maximum capacity, additional join attempts should be rejected until a participant leaves.
**Validates: Requirements 3.5, 3.6**

### Property 10: Chat Message Broadcast

_For any_ chat message sent by a participant, all other participants in the same room should receive the message within 1 second.
**Validates: Requirements 6.2**

### Property 11: Ownership Transfer on Owner Leave

_For any_ room where the owner leaves without closing the room, ownership should be transferred to the longest-serving moderator or participant.
**Validates: Requirements 8.3**

### Property 12: Agora Token Validity

_For any_ participant joining a room, the generated Agora RTC token should be valid and allow connection to the specified channel.
**Validates: Requirements 9.1, 9.3**

### Property 13: Room Cleanup

_For any_ room with zero participants for more than 5 minutes, the room should be automatically closed and archived.
**Validates: Requirements 8.4**

### Property 14: Participant Removal Cleanup

_For any_ participant who is removed from a room, their video, audio, and chat connections should be terminated immediately.
**Validates: Requirements 3.4**

### Property 15: Video Stream Limit

_For any_ room, the number of active video streams should not exceed 16 simultaneous streams.
**Validates: Requirements 5.6**

## Error Handling

### Error Types

```typescript
export enum WatchTogetherErrorCode {
  ROOM_NOT_FOUND = "ROOM_NOT_FOUND",
  ROOM_FULL = "ROOM_FULL",
  INVALID_PASSWORD = "INVALID_PASSWORD",
  UNAUTHORIZED = "UNAUTHORIZED",
  ALREADY_IN_ROOM = "ALREADY_IN_ROOM",
  AGORA_TOKEN_FAILED = "AGORA_TOKEN_FAILED",
  SYNC_FAILED = "SYNC_FAILED",
  NETWORK_ERROR = "NETWORK_ERROR",
}

export class WatchTogetherError extends Error {
  constructor(
    public code: WatchTogetherErrorCode,
    message: string,
  ) {
    super(message);
  }
}
```

### Error Handling Strategy

1. **Network Errors**: Implement exponential backoff retry for WebSocket reconnection
2. **Agora Connection Failures**: Display user-friendly error and provide retry option
3. **Sync Desynchronization**: Automatically resync participants when drift exceeds 2 seconds
4. **Room Full**: Display clear message and suggest creating a new room
5. **Authentication Failures**: Redirect to login page with return URL
6. **Invalid Password**: Allow 3 retry attempts before temporary lockout

### Graceful Degradation

- If video fails, continue with audio only
- If Agora fails, continue with chat and sync (no video/audio)
- If sync fails, allow manual resync button
- If chat fails, display local messages only with warning

## Testing Strategy

### Unit Tests

Unit tests will verify specific examples and edge cases:

- Room creation with valid/invalid data
- Password validation for private rooms
- Role-based permission checks
- Participant count updates
- Message formatting and validation
- Agora token generation
- Error handling for specific scenarios

### Property-Based Tests

Property-based tests will verify universal properties across all inputs using **fast-check** library (minimum 100 iterations per test):

Each property test must reference its design document property and run at least 100 iterations:

**Test 1: Room Creation Uniqueness**

```typescript
// Feature: watch-together, Property 1: Room Creation Uniqueness
// Validates: Requirements 1.1, 1.6
fc.assert(
  fc.asyncProperty(
    fc.array(
      fc.record({ ownerId: fc.uuid(), movieId: fc.uuid(), title: fc.string() }),
    ),
    async (roomRequests) => {
      const rooms = await Promise.all(
        roomRequests.map((req) => createRoom(req)),
      );
      const ids = rooms.map((r) => r.id);
      const channels = rooms.map((r) => r.agoraChannelName);
      return (
        new Set(ids).size === ids.length &&
        new Set(channels).size === channels.length
      );
    },
  ),
  { numRuns: 100 },
);
```

**Test 2: Private Room Access Control**

```typescript
// Feature: watch-together, Property 2: Private Room Access Control
// Validates: Requirements 2.3, 2.4, 12.3
fc.assert(
  fc.asyncProperty(
    fc.record({
      room: fc.record({
        visibility: fc.constant("PRIVATE"),
        password: fc.string(),
      }),
      attemptPassword: fc.string(),
    }),
    async ({ room, attemptPassword }) => {
      const result = await joinRoom(room.id, attemptPassword);
      if (attemptPassword !== room.password) {
        return result.isError() && result.error.code === "INVALID_PASSWORD";
      }
      return result.isSuccess();
    },
  ),
  { numRuns: 100 },
);
```

**Test 3: Playback Synchronization Timing**

```typescript
// Feature: watch-together, Property 3: Playback Synchronization
// Validates: Requirements 4.1, 4.2, 4.3, 4.4
fc.assert(
  fc.asyncProperty(
    fc.record({
      roomId: fc.uuid(),
      control: fc.record({
        action: fc.constantFrom("PLAY", "PAUSE", "SEEK"),
        currentTime: fc.float({ min: 0, max: 7200 }),
      }),
    }),
    async ({ roomId, control }) => {
      const startTime = Date.now();
      const results = await broadcastPlaybackControl(roomId, control);
      const endTime = Date.now();
      return results.every((r) => r.receivedAt - startTime <= 500);
    },
  ),
  { numRuns: 100 },
);
```

**Test 4: Participant Count Consistency**

```typescript
// Feature: watch-together, Property 4: Participant Count Consistency
// Validates: Requirements 1.6, 2.6, 3.6
fc.assert(
  fc.asyncProperty(
    fc.record({
      roomId: fc.uuid(),
      operations: fc.array(fc.constantFrom("join", "leave")),
    }),
    async ({ roomId, operations }) => {
      for (const op of operations) {
        if (op === "join") await addParticipant(roomId);
        else await removeParticipant(roomId);
      }
      const room = await getRoomById(roomId);
      const participants = await getParticipantsByRoomId(roomId);
      return room.currentParticipants === participants.length;
    },
  ),
  { numRuns: 100 },
);
```

**Test 5: Role-Based Playback Control**

```typescript
// Feature: watch-together, Property 5: Role-Based Playback Control
// Validates: Requirements 4.5
fc.assert(
  fc.asyncProperty(
    fc.record({
      participant: fc.record({
        role: fc.constantFrom("OWNER", "MODERATOR", "VIEWER"),
      }),
      control: fc.record({ action: fc.constantFrom("PLAY", "PAUSE", "SEEK") }),
    }),
    async ({ participant, control }) => {
      const result = await sendPlaybackControl(participant, control);
      if (participant.role === "VIEWER") {
        return result.isError() && result.error.code === "UNAUTHORIZED";
      }
      return result.isSuccess();
    },
  ),
  { numRuns: 100 },
);
```

### Integration Tests

- End-to-end room creation and joining flow
- WebSocket connection and event handling
- Agora SDK integration with token generation
- Database transactions for participant management
- Frontend component integration with hooks

### Manual Testing Checklist

- Cinema UI appearance and responsiveness
- Video quality under various network conditions
- Audio synchronization with video
- Chat message delivery and display
- Mobile device compatibility
- Browser compatibility (Chrome, Firefox, Safari, Edge)

## Dependencies

### Backend Dependencies

```json
{
  "@nestjs/websockets": "^10.0.0",
  "@nestjs/platform-socket.io": "^10.0.0",
  "socket.io": "^4.6.0",
  "agora-access-token": "^2.0.4",
  "bcrypt": "^5.1.0"
}
```

### Frontend Dependencies

```json
{
  "socket.io-client": "^4.6.0",
  "agora-rtc-sdk-ng": "^4.19.0",
  "fast-check": "^3.15.0"
}
```

### Environment Variables

```env
# Agora Configuration
AGORA_APP_ID=your_agora_app_id
AGORA_APP_CERTIFICATE=your_agora_app_certificate

# WebSocket Configuration
WEBSOCKET_PORT=3001
WEBSOCKET_CORS_ORIGIN=http://localhost:3000
```

## Performance Considerations

1. **WebSocket Scaling**: Use Redis adapter for Socket.IO to support horizontal scaling
2. **Database Indexing**: Index on roomId, userId, and status fields for fast queries
3. **Agora Token Caching**: Cache generated tokens for 24 hours to reduce API calls
4. **Message Pagination**: Limit chat history to last 100 messages, load more on demand
5. **Video Quality**: Implement adaptive bitrate based on network conditions
6. **Cleanup Job**: Run scheduled job every 5 minutes to close inactive rooms

## Security Considerations

1. **Authentication**: Validate JWT tokens on WebSocket connection
2. **Authorization**: Verify user permissions before executing privileged operations
3. **Rate Limiting**: Limit chat messages to 10 per minute per user
4. **Password Hashing**: Hash private room passwords using bcrypt
5. **Token Expiration**: Set Agora tokens to expire after 24 hours
6. **Input Validation**: Sanitize all user inputs to prevent XSS attacks
7. **CORS Configuration**: Restrict WebSocket connections to allowed origins
