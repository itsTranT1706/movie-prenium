import { RoomStatus } from '../../domain/entities/room.entity';

export interface RoomOwnerDto {
  name: string;
  avatar?: string;
}

export interface RoomMovieDto {
  id: string;
  title: string;
  posterUrl?: string;
  backdropUrl?: string;
}

export class PublicRoomResponseDto {
  id: string;
  name: string;
  title: string;
  currentParticipants: number;
  maxParticipants: number;
  createdAt: Date;
  status: RoomStatus;
  owner?: RoomOwnerDto;
  movie?: RoomMovieDto;

  constructor(room: any) {
    this.id = room.id;
    this.name = room.name;
    this.title = room.title;
    this.currentParticipants = room.currentParticipants;
    this.maxParticipants = room.maxParticipants;
    this.createdAt = room.createdAt;
    this.status = room.status;

    if (room.owner) {
      this.owner = {
        name: room.owner.name,
        avatar: room.owner.avatar,
      };
    }

    if (room.movie) {
      this.movie = {
        id: room.movie.id,
        title: room.movie.title,
        posterUrl: room.movie.posterUrl,
        backdropUrl: room.movie.backdropUrl,
      };
    }
  }
}
