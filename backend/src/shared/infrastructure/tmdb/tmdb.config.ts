import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class TMDBConfigService {
  constructor(private readonly config: ConfigService) {}

  get apiKey(): string {
    return this.config.get<string>('tmdb.apiKey', '');
  }

  get baseUrl(): string {
    return this.config.get<string>('tmdb.baseUrl', 'https://api.themoviedb.org/3');
  }

  /** Address of a picture on TMDB, which the caller must re-host before storing. */
  getImageUrl(path: string | null | undefined, size = 'w500'): string | undefined {
    if (!path) return undefined;
    // The setting may already end in a size ("/w500"); two sizes in a row would be a broken address.
    const base = this.config
      .get<string>('tmdb.imageBaseUrl', 'https://image.tmdb.org/t/p')
      .replace(/\/(w\d+|original)\/?$/, '');
    return `${base}/${size}${path}`;
  }
}
