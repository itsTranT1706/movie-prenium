import { Injectable, Inject } from '@nestjs/common';
import {
    CURATED_MOVIE_REPOSITORY,
    ICuratedMovieRepository,
    CreateCuratedMovieData,
    CuratedMovie,
} from '../domain';
import { TMDBMovieProvider } from '@/modules/movie/infrastructure/adapters/tmdb-movie.provider';

@Injectable()
export class BulkAddCuratedMoviesUseCase {
    constructor(
        @Inject(CURATED_MOVIE_REPOSITORY)
        private readonly repository: ICuratedMovieRepository,
        private readonly tmdbProvider: TMDBMovieProvider,
    ) { }

    async execute(movies: CreateCuratedMovieData[]) {
        try {
            // Find current max order for this listKey to append
            const listKey = movies[0]?.listKey;
            if (!listKey) return { isFailure: false, value: [] };

            const existingMovies = await this.repository.findByListKey(listKey, false);
            let nextOrder = existingMovies.length > 0 
                ? Math.max(...existingMovies.map(m => m.order || 0)) + 1 
                : 0;

            const results: CuratedMovie[] = [];
            let skippedCount = 0;

            for (const movieData of movies) {
                // Check if already exists in this list to avoid duplicates
                const lookupId = movieData.externalId || movieData.slug;
                if (!lookupId) continue;

                const existing = await this.repository.findByExternalId(listKey, lookupId);
                if (!existing) {
                    // AUTO-ENRICH: If details are missing, fetch from provider
                    let finalMovieData = { ...movieData };
                    
                    if (movieData.externalId && (!movieData.logoUrl || (movieData.backdrops?.length ?? 0) === 0)) {
                        try {
                            const fullDetails = movieData.mediaType === 'TV' 
                                ? await this.tmdbProvider.getTVShowDetails(movieData.externalId)
                                : await this.tmdbProvider.getMovieDetails(movieData.externalId);
                            
                            if (fullDetails) {
                                finalMovieData = {
                                    ...finalMovieData,
                                    logoUrl: fullDetails.logoUrl || finalMovieData.logoUrl,
                                    backdropUrl: fullDetails.backdropUrl || finalMovieData.backdropUrl,
                                    backdrops: (fullDetails.backdrops?.length ?? 0) > 0 ? fullDetails.backdrops : finalMovieData.backdrops,
                                    posters: (fullDetails.posters?.length ?? 0) > 0 ? fullDetails.posters : finalMovieData.posters,
                                    trailerUrl: fullDetails.trailerUrl || finalMovieData.trailerUrl,
                                    description: fullDetails.description || finalMovieData.description,
                                    rating: fullDetails.rating || finalMovieData.rating,
                                };
                            }
                        } catch (e) {
                            // Ignore enrichment errors and proceed with basic data
                        }
                    }

                    const created = await this.repository.create({
                        ...finalMovieData,
                        order: nextOrder++,
                    });
                    results.push(created);
                } else {
                    skippedCount++;
                }
            }

            return { 
                isFailure: false, 
                value: {
                    added: results,
                    addedCount: results.length,
                    skippedCount
                }
            };
        } catch (error: any) {
            return {
                isFailure: true,
                error: { message: error.message || 'Failed to bulk add curated movies' },
            };
        }
    }
}
