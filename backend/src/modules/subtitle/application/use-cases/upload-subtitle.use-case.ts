import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import {
  readSubtitle,
  Subtitle,
  SUBTITLE_FILES,
  SUBTITLE_REPOSITORY,
  SubtitleFilesPort,
  SubtitleRepositoryPort,
} from '../../domain';
import { UploadSubtitleDto } from '../dto/subtitle.dto';
import { BilingualStatusService } from '../services/bilingual-status.service';

@Injectable()
export class UploadSubtitleUseCase {
  constructor(
    @Inject(SUBTITLE_REPOSITORY) private readonly subtitles: SubtitleRepositoryPort,
    @Inject(SUBTITLE_FILES) private readonly files: SubtitleFilesPort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
    private readonly bilingual: BilingualStatusService,
  ) {}

  async execute(file: Buffer | undefined, dto: UploadSubtitleDto): Promise<Subtitle> {
    if (!file) throw new BadRequestException('Subtitle file is required');
    const { text, type } = readSubtitle(file);
    const movie = await this.movies.find(dto.movieId);
    if (!movie) throw new NotFoundException('Movie not found');
    const subtitle = await this.subtitles.create({
      ...dto,
      movieId: movie.id,
      episodeNumber: dto.episodeNumber || null,
      url: await this.files.save(movie.id, text, type),
    });
    await this.bilingual.refresh(movie.id);
    return subtitle;
  }
}
