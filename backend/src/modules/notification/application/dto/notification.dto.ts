import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

export class RegisterDeviceDto {
  @IsString() @IsNotEmpty() @MaxLength(4096) token: string;
  @IsOptional() @IsString() @MaxLength(20) platform?: string;
}

export class NotificationsQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10_000) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
}

export class SendNotificationDto {
  @IsString() @IsNotEmpty() @MaxLength(200) title: string;
  @IsString() @IsNotEmpty() @MaxLength(2000) message: string;
  @IsString() @IsNotEmpty() @MaxLength(50) type: string;
  /** Everyone when it is missing or "ALL". */
  @IsOptional() @IsString() @MaxLength(64) targetUserId?: string;
  /** A page of ours or a web address. Never `javascript:`. */
  @IsOptional() @Matches(/^$|^(\/(?!\/)|https?:\/\/)\S*$/) @MaxLength(2048) linkUrl?: string;
  @IsOptional() @IsString() @MaxLength(2048) iconUrl?: string;
}
