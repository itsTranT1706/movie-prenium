import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../shared/infrastructure/prisma/prisma.service';
import { BilingualCacheService } from '../movie/infrastructure/services/bilingual-cache.service';
import { v2 as cloudinary } from 'cloudinary';

@Injectable()
export class SubtitleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bilingualCacheService: BilingualCacheService,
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

    // Upload to Cloudinary as raw file
    const uploadResult = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            resource_type: 'raw',
            type: 'authenticated',
            folder: `subtitles/${movieId}`,
            public_id: `${Date.now()}-${file.originalname}`,
          },
          (error, result) => {
            if (error) return reject(error);
            resolve(result);
          },
        )
        .end(file.buffer);
    });

    const url = (uploadResult as any).secure_url;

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

  private getPublicIdFromUrl(url: string): string {
    const vMatch = url.match(/\/v\d+\/(.+)$/);
    if (vMatch) return vMatch[1];

    // fallback
    const parts = url.split('/');
    const folderAndFile = parts.slice(parts.length - 3).join('/');
    return folderAndFile.split('.')[0];
  }

  private async updateMovieBilingualStatus(movieId: string) {
    const subtitles = await this.prisma.subtitle.findMany({
      where: { movieId },
      select: { language: true },
    });

    // Count unique languages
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

    return subtitles.map((sub) => {
      const isAuth = sub.url.includes('/authenticated/');
      let finalUrl = sub.url;

      if (isAuth) {
        const publicId = this.getPublicIdFromUrl(sub.url);
        finalUrl = cloudinary.utils.url(publicId, {
          sign_url: true,
          type: 'authenticated',
          resource_type: 'raw',
          secure: true,
          expires_at: Math.floor(Date.now() / 1000) + 7200, // Expires in 2 hours
        });
      }

      return {
        ...sub,
        url: finalUrl,
      };
    });
  }

  async deleteSubtitle(subtitleId: string) {
    const subtitle = await this.prisma.subtitle.findUnique({
      where: { id: subtitleId },
    });

    if (!subtitle) {
      throw new NotFoundException('Subtitle not found');
    }

    // Extract public_id from url
    const publicId = this.getPublicIdFromUrl(subtitle.url);
    const isAuth = subtitle.url.includes('/authenticated/');

    try {
      await cloudinary.uploader.destroy(publicId, {
        resource_type: 'raw',
        type: isAuth ? 'authenticated' : 'upload',
      });
    } catch (e) {
      console.error('Failed to delete subtitle from Cloudinary', e);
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
      let fetchUrl = subtitle.url;
      const isAuth = subtitle.url.includes('/authenticated/');

      if (isAuth) {
        const publicId = this.getPublicIdFromUrl(subtitle.url);
        fetchUrl = cloudinary.utils.url(publicId, {
          sign_url: true,
          type: 'authenticated',
          resource_type: 'raw',
          secure: true,
          expires_at: Math.floor(Date.now() / 1000) + 300, // Expires in 5 minutes
        });
      }

      const response = await fetch(fetchUrl);
      if (!response.ok) {
        throw new Error(
          `Failed to fetch from Cloudinary: ${response.statusText}`,
        );
      }
      return await response.text();
    } catch (e) {
      console.error('Proxy Subtitle Error:', e);
      throw new Error('Failed to fetch subtitle text');
    }
  }
}
