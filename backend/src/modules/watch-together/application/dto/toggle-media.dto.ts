import { IsBoolean, IsOptional } from 'class-validator';

export class ToggleMediaDto {
  @IsOptional()
  @IsBoolean()
  isVideoEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  isAudioEnabled?: boolean;
}
