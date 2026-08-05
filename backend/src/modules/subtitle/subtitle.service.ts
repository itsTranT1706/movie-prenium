import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../shared/infrastructure/prisma/prisma.service';
import { BilingualCacheService } from '../movie/infrastructure/services/bilingual-cache.service';
import { B2Service } from '../../shared/infrastructure/b2/b2.service';

@Injectable()
export class SubtitleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bilingualCacheService: BilingualCacheService,
    private readonly b2: B2Service,
  ) {}

  async uploadSubtitle(
    file: Express.Multer.File,
    movieId: string,
    language: string,
    label: string,
    episodeNumber?: number,
    isDefault: boolean = false,
  ) {
    if (!file) {
      throw new BadRequestException('Subtitle file is required');
    }

    const movie = await this.prisma.movie.findUnique({
      where: { id: movieId },
    });

    if (!movie) {
      throw new NotFoundException('Movie not found');
    }

    const key = `subtitles/${movieId}/${Date.now()}-${file.originalname}`;
    const url = await this.b2.uploadFile(key, file.buffer, file.mimetype || 'text/plain');

    const subtitle = await this.prisma.subtitle.create({
      data: {
        movieId,
        episodeNumber: episodeNumber ? Number(episodeNumber) : null,
        language,
        label,
        url,
        isDefault: String(isDefault) === 'true',
      },
    });

    await this.updateMovieBilingualStatus(movieId);

    return subtitle;
  }

  private async updateMovieBilingualStatus(movieId: string) {
    const subtitles = await this.prisma.subtitle.findMany({
      where: { movieId },
      select: { language: true },
    });

    const uniqueLangs = new Set(subtitles.map((s) => s.language.toLowerCase()));
    const isBilingual = uniqueLangs.size >= 2;

    const movie = await this.prisma.movie.update({
      where: { id: movieId },
      data: { isBilingual },
      select: { slug: true },
    });

    if (movie?.slug) {
      if (isBilingual) {
        this.bilingualCacheService.addSlug(movie.slug);
      } else {
        this.bilingualCacheService.removeSlug(movie.slug);
      }
    }
  }

  async getSubtitles(movieId: string, episodeNumber?: number) {
    const whereClause: any = { movieId };
    if (episodeNumber) {
      whereClause.episodeNumber = Number(episodeNumber);
    } else {
      whereClause.episodeNumber = null;
    }

    const subtitles = await this.prisma.subtitle.findMany({
      where: whereClause,
      orderBy: { language: 'asc' },
    });

    return Promise.all(
      subtitles.map(async (sub) => {
        if (sub.url.includes('res.cloudinary.com')) {
          return { ...sub, url: sub.url };
        }
        return sub;
      }),
    );
  }

  async deleteSubtitle(subtitleId: string) {
    const subtitle = await this.prisma.subtitle.findUnique({
      where: { id: subtitleId },
    });

    if (!subtitle) {
      throw new NotFoundException('Subtitle not found');
    }

    if (!subtitle.url.includes('res.cloudinary.com')) {
      const key = this.b2.extractKeyFromUrl(subtitle.url);
      if (key) {
        try {
          await this.b2.deleteFile(key);
        } catch (e) {
          console.error('Failed to delete subtitle from B2', e);
        }
      }
    }

    await this.prisma.subtitle.delete({
      where: { id: subtitleId },
    });

    await this.updateMovieBilingualStatus(subtitle.movieId);

    return { message: 'Subtitle deleted successfully' };
  }

  async proxySubtitle(subtitleId: string): Promise<string> {
    const subtitle = await this.prisma.subtitle.findUnique({
      where: { id: subtitleId },
    });

    if (!subtitle) {
      throw new NotFoundException('Subtitle not found');
    }

    try {
      if (subtitle.url.includes('res.cloudinary.com')) {
        const response = await fetch(subtitle.url);
        if (!response.ok) {
          throw new Error(`Failed to fetch subtitle: ${response.statusText}`);
        }
        return await response.text();
      }

      const key = this.b2.extractKeyFromUrl(subtitle.url);
      if (!key) {
        throw new Error('Invalid subtitle URL');
      }

      return await this.b2.fetchFileContent(key);
    } catch (e) {
      console.error('Proxy Subtitle Error:', e);
      throw new Error('Failed to fetch subtitle text');
    }
  }
}
