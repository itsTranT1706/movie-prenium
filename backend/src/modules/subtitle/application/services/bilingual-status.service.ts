import { Inject, Injectable } from '@nestjs/common';
import {
  BILINGUAL_MOVIES,
  BilingualMoviesPort,
  MOVIE_CACHE,
  MOVIE_CATALOG_WRITER,
  MovieCachePort,
  MovieCatalogWriterPort,
} from '@/modules/movie/domain';
import { SUBTITLE_REPOSITORY, SubtitleRepositoryPort } from '../../domain';

/** Keeps the language badges of a movie right after its subtitles changed. */
@Injectable()
export class BilingualStatusService {
  constructor(
    @Inject(SUBTITLE_REPOSITORY) private readonly subtitles: SubtitleRepositoryPort,
    @Inject(BILINGUAL_MOVIES) private readonly bilingual: BilingualMoviesPort,
    @Inject(MOVIE_CATALOG_WRITER) private readonly catalog: MovieCatalogWriterPort,
    @Inject(MOVIE_CACHE) private readonly cache: MovieCachePort,
  ) {}

  async refresh(movieId: string): Promise<void> {
    if (await this.catalog.refreshLanguages(movieId)) await this.cache.clear();
    const isBilingual = (await this.subtitles.findLanguages(movieId)).length >= 2;
    const slug = await this.subtitles.setBilingual(movieId, isBilingual);
    if (!slug) return;
    if (isBilingual) this.bilingual.addSlug(slug);
    else this.bilingual.removeSlug(slug);
  }
}
