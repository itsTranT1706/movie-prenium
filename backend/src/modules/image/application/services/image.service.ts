import { Inject, Injectable, Logger } from '@nestjs/common';
import { OBJECT_STORAGE, ObjectStoragePort } from '@/shared/ports';
import { ImageKind, isExternalTmdbImage, MANAGED_IMAGE_FOLDERS, toStoredImagePath } from '@/shared/utils/image-path';
import { IMAGE_CONVERTER, IMAGE_DOWNLOADER, ImageConverterPort, ImageDownloaderPort } from '../../domain';

type MaybeUrl = string | null | undefined;

/** Copies pictures of others to our storage. Always as a WebP we drew ourselves, always under a name we chose. */
@Injectable()
export class ImageService {
  private readonly logger = new Logger(ImageService.name);

  constructor(
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStoragePort,
    @Inject(IMAGE_CONVERTER) private readonly converter: ImageConverterPort,
    @Inject(IMAGE_DOWNLOADER) private readonly downloader: ImageDownloaderPort,
  ) {}

  /**
   * Stores the picture at [sourceUrl] under the fixed [key] and returns the key; a file that is already there is reused.
   * Null when it cannot be fetched or is not an image: callers then store NULL, never the link.
   */
  async rehostToKey(sourceUrl: string, key: string): Promise<string | null> {
    try {
      if (await this.storage.exists(key)) return key;
      const webp = await this.converter.toCleanWebp(await this.downloader.download(sourceUrl));
      await this.storage.put(key, webp, 'image/webp');
      return key;
    } catch (error) {
      this.logger.warn(`Could not re-host ${sourceUrl} as ${key}: ${(error as Error).message}`);
      return null;
    }
  }

  /**
   * The value to store for an actor's photo: our own path (`actors/{tmdbPersonId}.webp`) for a TMDB picture, our own path
   * unchanged, or null when there is no usable photo. A TMDB link is never returned.
   */
  async rehostActorPhoto(tmdbPersonId: string | number, url?: string | null): Promise<string | null> {
    if (!url) return null;
    if (!isExternalTmdbImage(url)) return toStoredImagePath(url);
    return this.rehostToKey(url, `actors/${tmdbPersonId}.webp`);
  }

  /**
   * Our own copy of a movie picture, as `{folder of the kind}/{slug}.webp`. [kind] is required on purpose: an image can
   * never land among those of another kind. Keeps the address it was given when no copy could be made.
   */
  async processExternalImageUrl(url: MaybeUrl, slug: MaybeUrl, kind: ImageKind): Promise<MaybeUrl> {
    const known = toStoredImagePath(url);
    if (!url || known !== url || !slug || (url.endsWith('.webp') && !url.startsWith('http'))) return known;
    return (await this.rehostToKey(url, `${MANAGED_IMAGE_FOLDERS[kind]}/${slug}.webp`)) ?? url;
  }
}
