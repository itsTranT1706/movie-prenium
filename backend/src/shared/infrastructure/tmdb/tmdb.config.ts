import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface TMDBConfig {
  apiKey: string;
  baseUrl: string;
  imageBaseUrl: string;
}

@Injectable()
export class TMDBConfigService {
  constructor(private readonly configService: ConfigService) {}

  get apiKey(): string {
    return this.configService.get<string>('tmdb.apiKey') || '';
  }

  get baseUrl(): string {
    return (
      this.configService.get<string>('tmdb.baseUrl') ||
      'https://api.themoviedb.org/3'
    );
  }

  get imageBaseUrl(): string {
    return (
      this.configService.get<string>('tmdb.imageBaseUrl') ||
      'https://image.tmdb.org/t/p'
    );
  }

  /**
   * Get full image URL from TMDB path
   */
  getImageUrl(
    path: string | null | undefined,
    size = 'w500',
  ): string | undefined {
    if (!path) return undefined;
    // Safeguard: Strip any trailing size (like /w500 or /original) from the base URL to prevent double prefixes
    const cleanBaseUrl = this.imageBaseUrl.replace(/\/w\d+|\/original$/, '');
    return `${cleanBaseUrl}/${size}${path}`;
  }
}
