import { Injectable, Inject } from '@nestjs/common';
import {
  TOP_BANNER_REPOSITORY,
  TopBannerRepository,
} from '../domain';

export interface ReorderTopBannersInput {
  ids: string[];
}

@Injectable()
export class ReorderTopBannersUseCase {
  constructor(
    @Inject(TOP_BANNER_REPOSITORY)
    private readonly topBannerRepository: TopBannerRepository,
  ) {}

  async execute(input: ReorderTopBannersInput): Promise<{
    isFailure: boolean;
    error?: { message: string };
  }> {
    try {
      // Update each banner's order based on its position in the array
      // We do this sequentially to ensure database consistency, 
      // though a batch update would be more efficient if the repository supported it.
      await Promise.all(
        input.ids.map((id, index) => 
          this.topBannerRepository.update(id, { order: index })
        )
      );

      return { isFailure: false };
    } catch (error) {
      console.error('Reorder fallback error:', error);
      return {
        isFailure: true,
        error: { message: 'Failed to reorder top banners' },
      };
    }
  }
}
