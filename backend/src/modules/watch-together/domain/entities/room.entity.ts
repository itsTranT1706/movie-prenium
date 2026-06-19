import { Participant } from './participant.entity';
// import { RoomStatus, RoomVisibility } from '@prisma/client';

export enum RoomVisibility {
  PUBLIC = 'PUBLIC',
  PRIVATE = 'PRIVATE',
}

export enum RoomStatus {
  WAITING = 'WAITING',
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  ENDED = 'ENDED',
}

export interface SyncState {
  state: 'playing' | 'paused';
  videoTime: number;
  serverTime: number;
  playbackRate: number;
}

export interface Room {
  id: string;
  publicCode: string;
  ownerId: string;
  movieId: string;
  currentEpisode?: number;
  serverIndex?: number;
  title: string;
  posterUrl?: string;
  backdropUrl?: string;
  visibility: RoomVisibility;
  password?: string;
  maxParticipants: number;
  currentParticipants: number;
  status: RoomStatus;
  syncState: SyncState;
  agoraChannelName: string;
  createdAt: Date;
  updatedAt: Date;
  participants?: Participant[];
  movie?: {
    id?: string;
    poster?: string;
    posterUrl?: string;
    backdropUrl?: string;
    title?: string;
  };
  owner?: {
    name?: string;
    avatar?: string;
  };
}

export interface CreateRoomData {
  ownerId: string;
  movieId: string;
  currentEpisode?: number;
  serverIndex?: number;
  title: string;
  posterUrl?: string;
  backdropUrl?: string;
  visibility: RoomVisibility;
  password?: string;
  maxParticipants?: number;
}
