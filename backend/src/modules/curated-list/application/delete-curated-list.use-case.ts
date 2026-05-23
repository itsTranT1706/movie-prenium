import { Injectable, Inject } from '@nestjs/common';
import { CURATED_LIST_REPOSITORY, ICuratedListRepository } from '../domain';

@Injectable()
export class DeleteCuratedListUseCase {
    constructor(
        @Inject(CURATED_LIST_REPOSITORY)
        private readonly repository: ICuratedListRepository,
    ) { }

    async execute(id: string) {
        try {
            await this.repository.delete(id);
            return { isFailure: false };
        } catch (error: any) {
            return {
                isFailure: true,
                error: { message: error.message || 'Failed to delete curated list' },
            };
        }
    }
}
