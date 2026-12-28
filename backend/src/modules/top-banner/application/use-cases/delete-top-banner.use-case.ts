import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { TOP_BANNER_REPOSITORY, TopBannerRepositoryPort } from '../../domain';

@Injectable()
export class DeleteTopBannerUseCase {
  constructor(@Inject(TOP_BANNER_REPOSITORY) private readonly banners: TopBannerRepositoryPort) {}

  async execute(id: string): Promise<Result<void>> {
    return (await this.banners.delete(id)) ? Result.ok() : Result.fail(new Error('Top banner not found'));
  }
}
