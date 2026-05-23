import { Injectable, Inject } from '@nestjs/common';
import { CURATED_LIST_REPOSITORY, ICuratedListRepository } from '../domain';

export interface CreateCuratedListInput {
    key: string;
    title: string;
    layoutType: string;
    description?: string;
    isActive?: boolean;
    order?: number;
}

@Injectable()
export class CreateCuratedListUseCase {
    constructor(
        @Inject(CURATED_LIST_REPOSITORY)
        private readonly repository: ICuratedListRepository,
    ) { }

    async execute(input: CreateCuratedListInput) {
        try {
            const existing = await this.repository.findByKey(input.key);
            if (existing) {
                return { isFailure: true, error: { message: 'List key already exists' } };
            }

            const list = await this.repository.create({
                ...input,
                isActive: input.isActive ?? true,
                order: input.order ?? 0,
            });

            return { isFailure: false, value: list };
        } catch (error: any) {
            return {
                isFailure: true,
                error: { message: error.message || 'Failed to create curated list' },
            };
        }
    }
}
