export type ParticipantRole = 'OWNER' | 'MODERATOR' | 'VIEWER';
export const ROOM_VISIBILITIES = ['PUBLIC', 'PRIVATE'] as const;
export type RoomVisibility = (typeof ROOM_VISIBILITIES)[number];
export type RoomStatus = 'WAITING' | 'ACTIVE' | 'PAUSED' | 'ENDED';

/** Where the video was at `serverTime`. Everyone works out "now" from it, against the clock of the server. */
export interface Timeline {
  state: 'playing' | 'paused';
  /** Seconds into the video. */
  videoTime: number;
  /** Milliseconds since 1970 on our clock. */
  serverTime: number;
  playbackRate: number;
}

export interface RoomParticipant {
  id: string;
  userId: string;
  roomId: string;
  role: ParticipantRole;
  isVideoEnabled: boolean;
  isAudioEnabled: boolean;
  socketId: string;
  agoraUid: number;
  joinedAt: Date;
  user?: { name: string | null; avatar: string | null };
}

export interface Room {
  id: string;
  publicCode: string;
  ownerId: string;
  movieId: string;
  currentEpisode: number;
  serverIndex: number;
  title: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  visibility: RoomVisibility;
  /** bcrypt hash. Never leaves the server: see room.presenter.ts. */
  password: string | null;
  maxParticipants: number;
  currentParticipants: number;
  status: RoomStatus;
  syncState: Timeline;
  agoraChannelName: string;
  createdAt: Date;
  updatedAt: Date;
  participants?: RoomParticipant[];
  owner?: { name: string | null; avatar: string | null };
  movie: {
    id?: string;
    externalId?: string | null;
    /** What the movie pages and the player open a movie by. Missing when the movie is not in our database. */
    slug?: string | null;
    title: string;
    posterUrl: string | null;
    backdropUrl: string | null;
  };
}

export interface RoomMessage {
  id: string;
  roomId: string;
  userId: string;
  content: string;
  type: string;
  createdAt: Date;
  user?: { name: string | null; avatar: string | null };
}

/** Sent inside the server when a room is gone; the gateway tells the people in it. */
export const ROOM_CLOSED = 'room.closed';
export interface RoomClosed {
  roomId: string;
}

export interface NewRoom {
  ownerId: string;
  movieId: string;
  title: string;
  visibility: RoomVisibility;
  passwordHash?: string;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  currentEpisode?: number;
  serverIndex?: number;
  maxParticipants?: number;
}

export interface NewParticipant {
  roomId: string;
  userId: string;
  role: ParticipantRole;
  socketId: string;
}
