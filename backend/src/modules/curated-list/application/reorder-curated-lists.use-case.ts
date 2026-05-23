import { Injectable, Inject } from '@nestjs/common';
import { CURATED_LIST_REPOSITORY, ICuratedListRepository } from '../domain';

@Injectable()
export class ReorderCuratedListsUseCase {
    constructor(
        @Inject(CURATED_LIST_REPOSITORY)
        private readonly repository: ICuratedListRepository,
    ) { }

    async execute(updates: { id: string; order: number }[]) {
        try {
            await this.repository.updateOrder(updates);
            return { isFailure: false };
        } catch (error: any) {
            return {
                isFailure: true,
                error: { message: error.message || 'Failed to reorder curated lists' },
            };
        }
    }
}
