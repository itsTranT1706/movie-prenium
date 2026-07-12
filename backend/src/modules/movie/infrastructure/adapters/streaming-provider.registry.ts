import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { StreamSource, StreamingProviderPort } from '../../domain';
import { KKPhimStreamingAdapter } from './kkphim-streaming.adapter';

@Injectable()
export class StreamingProviderRegistry implements OnModuleInit {
  private readonly logger = new Logger(StreamingProviderRegistry.name);
  private providers: StreamingProviderPort[] = [];

  private static readonly PROVIDER_CLASSES = [KKPhimStreamingAdapter];

  constructor(private readonly moduleRef: ModuleRef) {}

  async onModuleInit() {
    for (const ProviderClass of StreamingProviderRegistry.PROVIDER_CLASSES) {
      try {
        const provider = this.moduleRef.get(ProviderClass, { strict: false });
        if (provider) {
          this.providers.push(provider);
          this.logger.log(
            `Registered streaming provider: ${provider.providerName}`,
          );
        }
      } catch {
        this.logger.warn(`Provider ${ProviderClass.name} not available`);
      }
    }
  }

  /**
   * Aggregate streams from all registered providers
   */
  async getMovieStreams(
    identifier: string,
    mediaType: 'movie' | 'tv',
    originalName?: string,
  ): Promise<StreamSource[]> {
    const aggregateResults: StreamSource[] = [];
    const isTmdbId = /^\d+$/.test(identifier);

    const fetchPromises = this.providers.map(async (provider) => {
      try {
        let streams: StreamSource[] | null = null;

        if (isTmdbId) {
          // If it's a numeric ID, treat as TMDB ID
          streams = await provider.getStreamSources(identifier, mediaType);
        } else if (provider.getStreamSourcesBySlug) {
          // If it's a slug, use the specialized method if available
          streams = await provider.getStreamSourcesBySlug(identifier);
        } else if (originalName && provider.searchByTitle) {
          // Fallback to title search
          streams = await provider.searchByTitle(originalName);
        }

        return streams || [];
      } catch (error) {
        this.logger.error(
          `Provider ${provider.providerName} failed for ${identifier}: ${error.message}`,
        );
        return [];
      }
    });

    const results = await Promise.all(fetchPromises);
    results.forEach((streams) => {
      if (streams && streams.length > 0) {
        aggregateResults.push(...streams);
      }
    });

    return aggregateResults;
  }

  getProviders(): StreamingProviderPort[] {
    return this.providers;
  }

  getProviderByName(name: string): StreamingProviderPort | undefined {
    return this.providers.find((p) => p.providerName === name);
  }
}
