import { Inject, Injectable } from '@nestjs/common';
import { TOP_BANNER_REPOSITORY, TopBannerRepositoryPort } from '../../domain';

@Injectable()
export class ReorderTopBannersUseCase {
  constructor(@Inject(TOP_BANNER_REPOSITORY) private readonly banners: TopBannerRepositoryPort) {}

  execute(ids: string[]): Promise<void> {
    return this.banners.updateOrder(ids);
  }
}
