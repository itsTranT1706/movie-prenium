import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import * as FormData from 'form-data';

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
      const formData = new FormData();
      formData.append('key', this.apiKey);
      formData.append('action', 'upload');
      formData.append('source', file.buffer, {
        filename: file.originalname,
        contentType: file.mimetype,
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
