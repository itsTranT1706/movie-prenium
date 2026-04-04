import { Injectable, Inject } from '@nestjs/common';
import {
    CURATED_MOVIE_REPOSITORY,
    ICuratedMovieRepository,
    CuratedMovie,
} from '../domain';

@Injectable()
export class GetCuratedMoviesUseCase {
    constructor(
        @Inject(CURATED_MOVIE_REPOSITORY)
        private readonly repository: ICuratedMovieRepository,
    ) { }

    async execute(listKey: string, activeOnly: boolean = false) {
        try {
            const movies = await this.repository.findByListKey(listKey, activeOnly);
            return { isFailure: false, value: movies };
        } catch (error: any) {
            return {
                isFailure: true,
                error: { message: error.message || 'Failed to fetch curated movies' },
            };
        }
    }
}
