import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { SUBTITLE_FILES, SUBTITLE_REPOSITORY, SubtitleFilesPort, SubtitleRepositoryPort } from '../../domain';

/** The text of a subtitle, for players that may not read our storage directly. */
@Injectable()
export class ReadSubtitleUseCase {
  private readonly logger = new Logger(ReadSubtitleUseCase.name);

  constructor(
    @Inject(SUBTITLE_REPOSITORY) private readonly subtitles: SubtitleRepositoryPort,
    @Inject(SUBTITLE_FILES) private readonly files: SubtitleFilesPort,
  ) {}

  async execute(id: string): Promise<string> {
    const subtitle = await this.subtitles.findById(id);
    if (!subtitle) throw new NotFoundException('Subtitle not found');
    try {
      return await this.files.read(subtitle.url);
    } catch (error) {
      this.logger.warn(`Could not read subtitle ${id}: ${(error as Error).message}`);
      throw new NotFoundException('Subtitle not found');
    }
  }
}
