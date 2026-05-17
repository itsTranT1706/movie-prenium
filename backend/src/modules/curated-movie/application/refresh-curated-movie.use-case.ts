import { Injectable, Inject, Logger } from '@nestjs/common';
import {
    CURATED_MOVIE_REPOSITORY,
    ICuratedMovieRepository,
} from '../domain';
import { MOVIE_PROVIDER, MovieProviderPort } from '@/modules/movie/domain';
import { KKPhimMovieProvider } from '@/modules/movie/infrastructure/adapters';

@Injectable()
export class RefreshCuratedMovieUseCase {
    private readonly logger = new Logger(RefreshCuratedMovieUseCase.name);

    constructor(
        @Inject(CURATED_MOVIE_REPOSITORY)
        private readonly repository: ICuratedMovieRepository,
        private readonly kkphimProvider: KKPhimMovieProvider,
    ) { }

    async execute(id: string) {
        try {
            const movie = await this.repository.findById(id);

            if (!movie) {
                return { isFailure: true, error: { message: 'Movie not found in curated list' } };
            }

            if (!movie.slug) {
                return { isFailure: true, error: { message: 'Movie has no slug to fetch from source' } };
            }

            this.logger.log(`Refreshing curated movie: ${movie.title} (slug: ${movie.slug})`);

            const latest = await this.kkphimProvider.getMovieDetails(movie.slug);

            if (!latest) {
                return { isFailure: true, error: { message: `Could not find movie "${movie.slug}" on any provider` } };
            }

            const usedProvider = latest.provider ?? 'unknown';
            this.logger.log(`Got metadata from provider: ${usedProvider}`);

            // Only update volatile metadata fields
            // Convert Date to Year string if needed
            const latestYear = (latest.releaseDate instanceof Date 
                ? latest.releaseDate.getFullYear().toString() 
                : latest.releaseDate) as string | undefined;

            const updated = await this.repository.update(id, {
                episodeCurrent: latest.episodeCurrent ?? movie.episodeCurrent ?? undefined,
                quality: latest.quality ?? movie.quality ?? undefined,
                lang: latest.lang ?? movie.lang ?? undefined,
                duration: latest.duration ?? movie.duration ?? undefined,
                rating: latest.rating ?? movie.rating ?? undefined,
                posterUrl: latest.posterUrl ?? movie.posterUrl ?? undefined,
                backdropUrl: latest.backdropUrl ?? movie.backdropUrl ?? undefined,
                releaseDate: latestYear ?? movie.releaseDate ?? undefined,
            });

            this.logger.log(`Refreshed: ${movie.title} → episodeCurrent: ${updated.episodeCurrent}, quality: ${updated.quality}, lang: ${updated.lang}`);

            return { isFailure: false, value: updated };
        } catch (error: any) {
            this.logger.error(`Refresh failed for id ${id}: ${error.message}`);
            return {
                isFailure: true,
                error: { message: error.message || 'Failed to refresh movie from source' },
            };
        }
    }
}
