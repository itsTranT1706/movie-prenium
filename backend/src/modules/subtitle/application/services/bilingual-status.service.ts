import { Inject, Injectable } from '@nestjs/common';
import { BILINGUAL_MOVIES, BilingualMoviesPort } from '@/modules/movie/domain';
import { SUBTITLE_REPOSITORY, SubtitleRepositoryPort } from '../../domain';

/** Keeps the "Song ngữ" badge of a movie right after its subtitles changed. */
@Injectable()
export class BilingualStatusService {
  constructor(
    @Inject(SUBTITLE_REPOSITORY) private readonly subtitles: SubtitleRepositoryPort,
    @Inject(BILINGUAL_MOVIES) private readonly bilingual: BilingualMoviesPort,
  ) {}

  async refresh(movieId: string): Promise<void> {
    const isBilingual = (await this.subtitles.findLanguages(movieId)).length >= 2;
    const slug = await this.subtitles.setBilingual(movieId, isBilingual);
    if (!slug) return;
    if (isBilingual) this.bilingual.addSlug(slug);
    else this.bilingual.removeSlug(slug);
  }
}
