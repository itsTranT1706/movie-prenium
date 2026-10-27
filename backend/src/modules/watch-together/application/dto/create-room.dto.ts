import {
  IsString,
  IsEnum,
  IsOptional,
  IsInt,
  Min,
  Max,
  MaxLength,
  MinLength,
} from 'class-validator';
import { RoomVisibility } from '@prisma/client';

export class CreateRoomDto {
  @IsOptional()
  @IsString()
  ownerId: string;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  movieId: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5000)
  currentEpisode?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50)
  serverIndex?: number;

  @IsString()
  @MinLength(1)
  @MaxLength(120)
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
  @Max(50)
  maxParticipants?: number;
}
