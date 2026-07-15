import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import * as sharp from 'sharp';

@Injectable()
export class ImageService {
  private readonly logger = new Logger(ImageService.name);

  constructor(private readonly configService: ConfigService) {
    const cloud_name = this.configService.get<string>('CLOUDINARY_CLOUD_NAME');
    const api_key = this.configService.get<string>('CLOUDINARY_API_KEY');
    const api_secret = this.configService.get<string>('CLOUDINARY_API_SECRET');

    if (!cloud_name || !api_key || !api_secret) {
      this.logger.warn('Cloudinary credentials are not fully defined in .env');
    }

    cloudinary.config({
      cloud_name,
      api_key,
      api_secret,
    });
  }

  /**
   * Upload an image file buffer directly to Cloudinary via upload_stream
   * @param file The file object from Multer
   * @param folder Optional folder name on Cloudinary (defaults to 'general')
   */
  async uploadImage(file: any, folder: string = 'general'): Promise<string> {
    try {
      this.logger.log(
        `Processing image: ${file.originalname} (${file.size} bytes)`,
      );

      // 1. Convert to WebP and optimize with sharp to save bandwidth
      const webpBuffer = await sharp(file.buffer)
        .webp({ quality: 80, effort: 4 })
        .toBuffer();

      this.logger.log(
        `Image converted to WebP: ${webpBuffer.length} bytes (Reduced: ${Math.round((1 - webpBuffer.length / file.buffer.length) * 100)}%)`,
      );

      // 2. Upload to Cloudinary via stream
      return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          { folder: folder || 'general', format: 'webp' },
          (error, result) => {
            if (error) return reject(error);
            if (result) return resolve(result.secure_url);
            reject(new Error('Unknown upload error'));
          },
        );
        uploadStream.end(webpBuffer);
      });
    } catch (error) {
      this.logger.error(`Failed to upload image: ${error.message}`);
      throw error;
    }
  }

  /**
   * Automatically process external image URLs to use Cloudinary Fetch API
   * Zero delay (synchronous string manipulation).
   */
  processExternalImageUrl(url?: string | null): string | null | undefined {
    if (!url) return url;

    // Do not process internal paths, KKPhim, or already processed Cloudinary URLs
    if (
      url.startsWith('/') ||
      url.includes('phimimg.com') ||
      url.includes('kkphim') ||
      url.includes('res.cloudinary.com')
    ) {
      return url;
    }

    try {
      // Use Cloudinary fetch API to auto-convert to webp on the fly
      return cloudinary.url(url, {
        type: 'fetch',
        fetch_format: 'webp',
      });
    } catch (e) {
      this.logger.error(`Failed to process external image url: ${e.message}`);
      return url;
    }
  }
}
