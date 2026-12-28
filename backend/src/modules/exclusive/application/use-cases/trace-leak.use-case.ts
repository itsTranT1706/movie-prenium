import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  PLAYBACK_RECORD_REPOSITORY,
  PlaybackRecordRepositoryPort,
  WATERMARK_PATTERN,
  WATERMARK_REPOSITORY,
  WatermarkRepositoryPort,
} from '../../domain';

const RECENT = 50;

/** From the code read off a leaked recording to the account that was shown it. */
@Injectable()
export class TraceLeakUseCase {
  constructor(
    @Inject(WATERMARK_REPOSITORY) private readonly codes: WatermarkRepositoryPort,
    @Inject(PLAYBACK_RECORD_REPOSITORY) private readonly records: PlaybackRecordRepositoryPort,
  ) {}

  async execute(typed: string) {
    const code = typed.trim().toUpperCase();
    if (!WATERMARK_PATTERN.test(code)) throw new BadRequestException('Mã watermark gồm 8 chữ cái và chữ số');
    const user = await this.codes.findOwner(code);
    if (!user) throw new NotFoundException('Không có tài khoản nào dùng mã này');
    return { user, playbacks: await this.records.findByUser(user.id, RECENT) };
  }
}
