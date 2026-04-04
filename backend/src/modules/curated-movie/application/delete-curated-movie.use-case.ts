import { Injectable, Inject } from '@nestjs/common';
import {
    CURATED_MOVIE_REPOSITORY,
    ICuratedMovieRepository,
} from '../domain';

@Injectable()
export class DeleteCuratedMovieUseCase {
    constructor(
        @Inject(CURATED_MOVIE_REPOSITORY)
        private readonly repository: ICuratedMovieRepository,
    ) { }

    async execute(id: string) {
        try {
            await this.repository.delete(id);
            return { isFailure: false };
        } catch (error: any) {
            return {
                isFailure: true,
                error: { message: error.message || 'Failed to delete curated movie' },
            };
        }
    }
}
