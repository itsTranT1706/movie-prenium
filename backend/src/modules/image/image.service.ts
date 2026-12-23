import { Injectable, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import sharpModule = require('sharp');
import { B2Service } from '../../shared/infrastructure/b2/b2.service';
import {
  ImageKind,
  MANAGED_IMAGE_FOLDERS,
  isExternalTmdbImage,
  toStoredImagePath,
} from '../../shared/infrastructure/cdn/cdn.util';
import { PrismaService } from '../../shared/infrastructure/prisma/prisma.service';
import { OnEvent } from '@nestjs/event-emitter';

// Under require() sharp exports the function itself, but its typings describe a default export.
const sharp = sharpModule as unknown as typeof sharpModule.default;

/** A small file can decode to a huge bitmap; 50 MP covers phone cameras. */
const MAX_UPLOAD_PIXELS = 50_000_000;

@Injectable()
export class ImageService {
  private readonly logger = new Logger(ImageService.name);
  private readonly b2PublicUrl: string;

  constructor(
    private readonly b2: B2Service,
    private readonly prisma: PrismaService,
  ) {
    this.b2PublicUrl =
      process.env.B2_PUBLIC_URL ||
      `https://${process.env.B2_BUCKET || 'phephim'}.s3.us-west-004.backblazeb2.com`;
  }

  async uploadImage(file: any, folder: string = 'general'): Promise<string> {
    try {
      this.logger.log(
        `Processing image: ${file.originalname} (${file.size} bytes)`,
      );

      const webpBuffer = await sharp(file.buffer, { limitInputPixels: MAX_UPLOAD_PIXELS })
        .webp({ quality: 80, effort: 4 })
        .toBuffer();

      this.logger.log(
        `Image converted to WebP: ${webpBuffer.length} bytes (Reduced: ${Math.round((1 - webpBuffer.length / file.buffer.length) * 100)}%)`,
      );

      const key = `images/${folder}/${uuidv4()}.webp`;
      await this.b2.uploadFile(key, webpBuffer, 'image/webp');
      return key;
    } catch (error) {
      this.logger.error(`Failed to upload image: ${error.message}`);
      throw error;
    }
  }

  /**
   * Stored form of an image URL we do not re-host (actor photos, provider posters): our own CDN URLs
   * become stored paths, anything else passes through untouched.
   */
  normalizeStoredUrl(url?: string | null): string | null | undefined {
    if (!url) return url;
    return url.startsWith(this.b2PublicUrl) ? toStoredImagePath(url) : url;
  }

  /**
   * Re-hosts an external image of [kind] for [slug]. [kind] is required on purpose: the storage folder
   * is derived from it, so a caller can never silently land an image in another kind's namespace.
   */
  /**
   * Stores the picture at [sourceUrl] on our storage under the fixed [key] (WebP) and returns [key]. A file that already
   * exists is reused. Returns null when the download fails or is not an image: callers then store NULL, never the link.
   */
  async rehostToKey(sourceUrl: string, key: string): Promise<string | null> {
    try {
      if (await this.b2.headExists(key)) return key;
      const res = await fetch(sourceUrl, { signal: AbortSignal.timeout(30000) });
      if (!res.ok || !(res.headers.get('content-type') ?? '').startsWith('image/')) return null;
      const webp = await sharp(Buffer.from(await res.arrayBuffer())).webp({ quality: 80, effort: 4 }).toBuffer();
      await this.b2.uploadFile(key, webp, 'image/webp');
      return key;
    } catch (error) {
      this.logger.warn(`Could not re-host ${sourceUrl} as ${key}: ${error.message}`);
      return null;
    }
  }

  /**
   * The value to store for an actor's photo: our own path (`actors/{tmdbPersonId}.webp`) for a TMDB picture, our own path
   * unchanged, or null when there is no usable photo. A TMDB link is never returned.
   */
  async rehostActorPhoto(tmdbPersonId: string | number, url?: string | null): Promise<string | null> {
    if (!url) return null;
    if (!isExternalTmdbImage(url)) return this.normalizeStoredUrl(url) ?? null;
    return this.rehostToKey(url, `actors/${tmdbPersonId}.webp`);
  }

  async processExternalImageUrl(
    url: string | null | undefined,
    slug: string | null | undefined,
    kind: ImageKind,
  ): Promise<string | null | undefined> {
    if (!url) return url;
    if (url.startsWith(this.b2PublicUrl)) return toStoredImagePath(url);
    if (slug) return this.processMovieImageForStorage(url, slug, kind);
    return url;
  }

  /**
   * Downloads an external image, converts to WebP and uploads to B2 under
   * `{folder}/{slug}.webp` (matching the batch migration naming so the two
   * never collide). Skips when the key already exists. Returns the stored path
   * (no CDN domain) so callers write paths into the DB. Used by WRITE paths
   * such as the periodic movie sync cron job.
   */
  async processMovieImageForStorage(
    url: string | null | undefined,
    slug: string | null | undefined,
    kind: ImageKind,
  ): Promise<string | null | undefined> {
    const folder = MANAGED_IMAGE_FOLDERS[kind];
    if (!url) return url;
    if (url.startsWith(this.b2PublicUrl)) return toStoredImagePath(url);
    if (url.endsWith('.webp') && !url.startsWith('http')) return url;

    if (!slug) {
      this.logger.warn(`No slug for image, falling back to original URL: ${url}`);
      return url;
    }

    const key = `${folder}/${slug}.webp`;
    if (await this.b2.headExists(key)) {
      return key;
    }

    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) {
        this.logger.warn(`Failed to download image (${response.status}): ${url}`);
        return url;
      }
      const buffer = Buffer.from(await response.arrayBuffer());
      const webpBuffer = await sharp(buffer).webp({ quality: 80, effort: 4 }).toBuffer();
      await this.b2.uploadFile(key, webpBuffer, 'image/webp');
      this.logger.log(`Uploaded image to B2: ${key}`);
      return key;
    } catch (error) {
      this.logger.error(`Failed to process movie image to B2: ${error.message}`);
      return url;
    }
  }

  @OnEvent('movie.image.upload_requested')
  async handleImageUploadAsync(payload: { slug: string; posterUrl: string | null; backdropUrl: string | null }) {
    try {
      const updates: any = {};
      if (payload.posterUrl && !payload.posterUrl.startsWith('movies/poster/')) {
        const key = await this.processMovieImageForStorage(payload.posterUrl, payload.slug, 'poster');
        if (key && key !== payload.posterUrl) {
          updates.posterUrl = key;
        }
      }
      
      if (payload.backdropUrl && !payload.backdropUrl.startsWith('movies/backdrop/')) {
         const key = await this.processMovieImageForStorage(payload.backdropUrl, payload.slug, 'backdrop');
         if (key && key !== payload.backdropUrl) {
           updates.backdropUrl = key;
         }
      }

      if (Object.keys(updates).length > 0) {
        await this.prisma.movie.updateMany({
          where: { slug: payload.slug },
          data: updates,
        });
        this.logger.log(`Async image upload completed and DB updated for slug: ${payload.slug}`);
      }
    } catch (error) {
      this.logger.error(`Error in handleImageUploadAsync for ${payload.slug}: ${error.message}`);
    }
  }
}
