import { IsString, IsEnum, MinLength } from 'class-validator';
import { ParticipantRole } from '../../domain';

export class ManageParticipantDto {
  @IsString()
  @MinLength(1)
  participantId: string;

  @IsEnum(ParticipantRole)
  role: ParticipantRole;
}

export class KickParticipantDto {
  @IsString()
  @MinLength(1)
  participantId: string;
}
