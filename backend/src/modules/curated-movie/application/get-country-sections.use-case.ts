import { Injectable, Inject } from '@nestjs/common';
import {
    CURATED_MOVIE_REPOSITORY,
    ICuratedMovieRepository,
    CuratedMovie,
} from '../domain';
import { PrismaService } from '@/shared/infrastructure/prisma';

@Injectable()
export class GetCountrySectionsUseCase {
    constructor(
        @Inject(CURATED_MOVIE_REPOSITORY)
        private readonly repository: ICuratedMovieRepository,
        private readonly prisma: PrismaService,
    ) { }

    async execute() {
        try {
            // 1. Find the list that is configured as COUNTRY_ROW
            const countryList = await this.prisma.curatedList.findFirst({
                where: { layoutType: 'COUNTRY_ROW', isActive: true }
            });

            if (!countryList) {
                return { isFailure: false, value: { korea: [], china: [], usuk: [] } };
            }

            // 2. Fetch all movies in this specific list
            const movies = await this.repository.findByListKey(countryList.key, false);

            // 3. Group them by category field
            return {
                isFailure: false,
                value: {
                    korea: movies.filter(m => m.category === 'KOREA'),
                    china: movies.filter(m => m.category === 'CHINA'),
                    usuk: movies.filter(m => m.category === 'USUK'),
                }
            };
        } catch (error: any) {
            return {
                isFailure: true,
                error: { message: error.message || 'Failed to fetch combined country sections' },
            };
        }
    }
}
