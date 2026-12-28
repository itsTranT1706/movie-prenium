import { IsEnum, IsNotEmpty, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import { UserEventType } from '../../domain';

export class RecordEventDto {
  @IsString() @IsNotEmpty() @MaxLength(300) movieId: string;
  @IsEnum(UserEventType, { message: 'Invalid event type' }) eventType: UserEventType;
  @IsOptional() @IsObject() metadata?: Record<string, unknown>;
}
