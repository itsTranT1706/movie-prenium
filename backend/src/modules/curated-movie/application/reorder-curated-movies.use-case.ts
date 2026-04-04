import { Injectable, Inject } from '@nestjs/common';
import {
    CURATED_MOVIE_REPOSITORY,
    ICuratedMovieRepository,
} from '../domain';

export interface ReorderCuratedMoviesInput {
    listKey: string;
    updates: { id: string; order: number }[];
}

@Injectable()
export class ReorderCuratedMoviesUseCase {
    constructor(
        @Inject(CURATED_MOVIE_REPOSITORY)
        private readonly repository: ICuratedMovieRepository,
    ) { }

    async execute(input: ReorderCuratedMoviesInput) {
        try {
            await this.repository.updateOrders(input.updates);
            return { isFailure: false };
        } catch (error: any) {
            return {
                isFailure: true,
                error: { message: error.message || 'Failed to reorder curated movies' },
            };
        }
    }
}
