import { Inject, Injectable } from '@nestjs/common';
import { ShownBanner, shownBanner, TOP_BANNER_REPOSITORY, TopBannerRepositoryPort } from '../../domain';

@Injectable()
export class GetTopBannersUseCase {
  constructor(@Inject(TOP_BANNER_REPOSITORY) private readonly banners: TopBannerRepositoryPort) {}

  async execute(options: { visibleOnly: boolean }): Promise<ShownBanner[]> {
    return (await this.banners.findAll(options)).map(shownBanner);
  }
}
