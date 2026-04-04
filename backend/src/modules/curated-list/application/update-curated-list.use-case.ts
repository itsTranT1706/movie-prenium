import { Injectable, Inject } from '@nestjs/common';
import { CURATED_LIST_REPOSITORY, ICuratedListRepository } from '../domain';

@Injectable()
export class UpdateCuratedListUseCase {
    constructor(
        @Inject(CURATED_LIST_REPOSITORY)
        private readonly repository: ICuratedListRepository,
    ) { }

    async execute(id: string, input: any) {
        try {
            const list = await this.repository.update(id, input);
            return { isFailure: false, value: list };
        } catch (error: any) {
            return {
                isFailure: true,
                error: { message: error.message || 'Failed to update curated list' },
            };
        }
    }
}
