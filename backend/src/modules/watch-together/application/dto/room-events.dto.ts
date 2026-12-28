import { ClassConstructor, plainToInstance, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
  validateSync,
} from 'class-validator';

export const REACTIONS = ['❤️', '😂', '😮', '👏', '🔥'];
const DAY_SEC = 86_400;

/** Clients also send a `userId`. It is dropped here: who is speaking is known from the connection. */
class RoomEvent {
  @IsString() @IsNotEmpty() @MaxLength(64) roomId: string;
}

export class JoinEvent extends RoomEvent {
  @IsOptional() @IsString() @MaxLength(64) password?: string;
}

export class RejoinEvent extends RoomEvent {}

export class LeaveEvent extends RoomEvent {
  /** The owner closes the room for everyone. */
  @IsOptional() @IsBoolean() isIntentionalClose?: boolean;
}

export class PlaybackCommand {
  @IsIn(['PLAY', 'PAUSE', 'SEEK', 'SYNC']) action: 'PLAY' | 'PAUSE' | 'SEEK' | 'SYNC';
  @IsIn(['playing', 'paused']) state: 'playing' | 'paused';
  @IsNumber({ allowNaN: false, allowInfinity: false }) @Min(0) @Max(DAY_SEC) videoTime: number;
  @IsNumber({ allowNaN: false, allowInfinity: false }) @Min(0.25) @Max(4) playbackRate: number;
}

export class PlaybackEvent extends RoomEvent {
  @IsNotEmpty() @ValidateNested() @Type(() => PlaybackCommand) control: PlaybackCommand;
}

export class EpisodeEvent extends RoomEvent {
  @IsInt() @Min(1) @Max(5000) currentEpisode: number;
  @IsInt() @Min(0) @Max(50) serverIndex: number;
}

class ChatText {
  @IsString() @MaxLength(500) content: string;
}

export class ChatEvent extends RoomEvent {
  @IsNotEmpty() @ValidateNested() @Type(() => ChatText) message: ChatText;
}

export class ReactionEvent extends RoomEvent {
  @IsIn(REACTIONS) emoji: string;
}

export class TypingEvent extends RoomEvent {
  @IsOptional() @IsBoolean() isTyping?: boolean;
}

/** The event with only the fields of [type], or null when anything about it is wrong. Never throws. */
export function readEvent<T extends object>(type: ClassConstructor<T>, payload: unknown): T | null {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) return null;
  const event = plainToInstance(type, payload);
  return validateSync(event, { whitelist: true, forbidUnknownValues: true }).length ? null : event;
}
