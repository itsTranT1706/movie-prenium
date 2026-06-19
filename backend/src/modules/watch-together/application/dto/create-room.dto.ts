import { IsString, IsEnum, IsOptional, IsInt, Min } from 'class-validator';
import { RoomVisibility } from '@prisma/client';

export class CreateRoomDto {
  @IsOptional()
  @IsString()
  ownerId: string;

  @IsString()
  movieId: string;

  @IsOptional()
  @IsInt()
  currentEpisode?: number;

  @IsOptional()
  @IsInt()
  serverIndex?: number;

  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  posterUrl?: string;

  @IsOptional()
  @IsString()
  backdropUrl?: string;

  @IsEnum(RoomVisibility)
  visibility: RoomVisibility;

  @IsOptional()
  @IsString()
  password?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxParticipants?: number;
}
