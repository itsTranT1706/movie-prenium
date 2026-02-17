import { IsEnum, IsNumber, IsString } from 'class-validator';
import { PlaybackAction } from '../../domain/ports/room-sync.service.port';

export class PlaybackControlDto {
  @IsEnum(PlaybackAction)
  action: PlaybackAction;

  @IsString()
  state: 'playing' | 'paused';

  @IsNumber()
  videoTime: number;

  @IsNumber()
  serverTime: number;

  @IsNumber()
  playbackRate: number;
}
