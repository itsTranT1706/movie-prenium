import { Injectable, Inject } from '@nestjs/common';
import {
    CURATED_MOVIE_REPOSITORY,
    ICuratedMovieRepository,
    UpdateCuratedMovieData,
} from '../domain';

@Injectable()
export class UpdateCuratedMovieUseCase {
    constructor(
        @Inject(CURATED_MOVIE_REPOSITORY)
        private readonly repository: ICuratedMovieRepository,
    ) { }

    async execute(id: string, data: UpdateCuratedMovieData) {
        try {
            const movie = await this.repository.update(id, data);
            return { isFailure: false, value: movie };
        } catch (error: any) {
            return {
                isFailure: true,
                error: { message: error.message || 'Failed to update curated movie' },
            };
        }
    }
}
