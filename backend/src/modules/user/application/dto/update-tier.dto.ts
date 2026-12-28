import { IsIn } from 'class-validator';

export class UpdateTierDto {
  @IsIn(['FREE', 'PRO']) tier: 'FREE' | 'PRO';
}
