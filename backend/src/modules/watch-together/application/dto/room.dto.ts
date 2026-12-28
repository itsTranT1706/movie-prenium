import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ROOM_VISIBILITIES, RoomVisibility } from '../../domain';

export class CreateRoomDto {
  @IsString() @IsNotEmpty() @MaxLength(200) movieId: string;
  @IsString() @IsNotEmpty() @MaxLength(120) title: string;
  @IsIn(ROOM_VISIBILITIES) visibility: RoomVisibility;
  /** An empty field in a form means no password. */
  @Transform(({ value }: { value: unknown }) => (value === '' ? undefined : value))
  @IsOptional()
  @IsString()
  @MinLength(4)
  @MaxLength(64)
  password?: string;
  @IsOptional() @IsString() @MaxLength(2048) posterUrl?: string;
  @IsOptional() @IsString() @MaxLength(2048) backdropUrl?: string;
  @IsOptional() @IsInt() @Min(1) @Max(5000) currentEpisode?: number;
  @IsOptional() @IsInt() @Min(0) @Max(50) serverIndex?: number;
  @IsOptional() @IsInt() @Min(1) @Max(50) maxParticipants?: number;
}

export class RoomsQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
}

export class RoomCodeParam {
  @Matches(/^[A-Za-z0-9]{4,32}$/) publicCode: string;
}
