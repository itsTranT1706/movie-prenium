import { Injectable, Inject } from '@nestjs/common';
import {
    CURATED_MOVIE_REPOSITORY,
    ICuratedMovieRepository,
} from '../domain';

@Injectable()
export class BulkDeleteCuratedMoviesUseCase {
    constructor(
        @Inject(CURATED_MOVIE_REPOSITORY)
        private readonly repository: ICuratedMovieRepository,
    ) { }

    async execute(ids: string[]) {
        try {
            await this.repository.deleteMany(ids);
            return { isFailure: false };
        } catch (error: any) {
            return {
                isFailure: true,
                error: { message: error.message || 'Failed to bulk delete curated movies' },
            };
        }
    }
}
