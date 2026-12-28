import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { SUBTITLE_FILES, SUBTITLE_REPOSITORY, SubtitleFilesPort, SubtitleRepositoryPort } from '../../domain';
import { BilingualStatusService } from '../services/bilingual-status.service';

@Injectable()
export class DeleteSubtitleUseCase {
  constructor(
    @Inject(SUBTITLE_REPOSITORY) private readonly subtitles: SubtitleRepositoryPort,
    @Inject(SUBTITLE_FILES) private readonly files: SubtitleFilesPort,
    private readonly bilingual: BilingualStatusService,
  ) {}

  async execute(id: string): Promise<void> {
    const subtitle = await this.subtitles.findById(id);
    if (!subtitle) throw new NotFoundException('Subtitle not found');
    await this.files.delete(subtitle.url);
    await this.subtitles.delete(id);
    await this.bilingual.refresh(subtitle.movieId);
  }
}
