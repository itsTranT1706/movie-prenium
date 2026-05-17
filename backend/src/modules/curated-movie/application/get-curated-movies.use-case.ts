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

    async execute(listKey: string, activeOnly: boolean = false, page: number = 1, limit?: number) {
        try {
            const { items, total } = await this.repository.findPaginatedByListKey(listKey, activeOnly, page, limit);
            const totalPages = limit ? Math.ceil(total / limit) : 1;
            
            return { 
                isFailure: false, 
                value: items,
                pagination: {
                    total,
                    page,
                    limit: limit || total,
                    totalPages
                }
            };
        } catch (error: any) {
            return {
                isFailure: true,
                error: { message: error.message || 'Failed to fetch curated movies' },
            };
        }
    }
}
