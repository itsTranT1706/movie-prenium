import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { MOVIE_CACHE, MovieCachePort } from '@/modules/movie/domain';
import { EXCLUSIVE_LINK_REPOSITORY, ExclusiveLink, ExclusiveLinkRepositoryPort } from '../../domain';
import { UpdateLinkDto } from '../dto/exclusive.dto';

@Injectable()
export class UpdateExclusiveLinkUseCase {
  constructor(
    @Inject(EXCLUSIVE_LINK_REPOSITORY) private readonly links: ExclusiveLinkRepositoryPort,
    @Inject(MOVIE_CACHE) private readonly cache: MovieCachePort,
  ) {}

  async execute(id: string, { isActive, movieId }: UpdateLinkDto): Promise<ExclusiveLink> {
    if (movieId && !(await this.links.isInCatalog(movieId))) {
      throw new BadRequestException('Phim được chọn không có trong danh mục');
    }
    const link = await this.links.update(id, { isActive, movieId });
    await this.cache.clear();
    return link;
  }
}
