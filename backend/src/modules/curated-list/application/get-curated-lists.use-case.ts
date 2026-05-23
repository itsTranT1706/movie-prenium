import { Injectable, Inject } from '@nestjs/common';
import { CURATED_LIST_REPOSITORY, ICuratedListRepository } from '../domain';

@Injectable()
export class GetCuratedListsUseCase {
    constructor(
        @Inject(CURATED_LIST_REPOSITORY)
        private readonly repository: ICuratedListRepository,
    ) { }

    async execute(activeOnly: boolean = false) {
        try {
            const lists = await this.repository.findAll(activeOnly);
            return { isFailure: false, value: lists };
        } catch (error: any) {
            return {
                isFailure: true,
                error: { message: error.message || 'Failed to fetch curated lists' },
            };
        }
    }
}
