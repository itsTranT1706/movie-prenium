import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import * as FormData from 'form-data';
import * as sharp from 'sharp';

@Injectable()
export class ImageService {
  private readonly logger = new Logger(ImageService.name);
  private readonly apiKey: string;
  private readonly apiUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.apiKey = this.configService.get<string>('FREEIMAGE_API_KEY') || '';
    this.apiUrl = this.configService.get<string>('FREEIMAGE_API_URL') || '';
    
    if (!this.apiKey) {
      this.logger.warn('FREEIMAGE_API_KEY is not defined in .env');
    }
  }

  async uploadImage(file: any): Promise<string> {
    try {
      this.logger.log(`Processing image: ${file.originalname} (${file.size} bytes)`);

      // 1. Convert to WebP and optimize
      const webpBuffer = await sharp(file.buffer)
        .webp({ quality: 80, effort: 4 }) // Effort 4 is a good balance between speed and compression
        .toBuffer();

      this.logger.log(`Image converted to WebP: ${webpBuffer.length} bytes (Reduced: ${Math.round((1 - webpBuffer.length / file.buffer.length) * 100)}%)`);

      const formData = new FormData();
      formData.append('key', this.apiKey);
      formData.append('action', 'upload');
      
      // Ensure the filename has .webp extension
      const originalName = file.originalname || 'upload.png';
      const baseName = originalName.includes('.') 
        ? originalName.substring(0, originalName.lastIndexOf('.')) 
        : originalName;

      formData.append('source', webpBuffer, {
        filename: `${baseName}.webp`,
        contentType: 'image/webp',
      });
      formData.append('format', 'json');

      const response = await firstValueFrom(
        this.httpService.post(this.apiUrl, formData, {
          headers: formData.getHeaders(),
        }),
      );

      if (response.data.status_code === 200 && response.data.image) {
        return response.data.image.url;
      }

      throw new Error(response.data.status_txt || 'Upload failed');
    } catch (error) {
      this.logger.error(`Failed to upload image: ${error.message}`);
      throw error;
    }
  }
}
