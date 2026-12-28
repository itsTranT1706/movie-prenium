import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { slugify } from '@/shared/utils/slugify';
import { REVIEW_REPOSITORY, ReviewRepositoryPort, ReviewSection } from '../../domain';
import { UpdateSectionDto } from '../dto/review.dto';
@Injectable()
export class UpdateSectionUseCase {
  constructor(@Inject(REVIEW_REPOSITORY) private readonly reviews: ReviewRepositoryPort) {}

  async execute(id: string, dto: UpdateSectionDto): Promise<ReviewSection> {
    const section = await this.reviews.updateSection(id, { ...dto, slug: dto.name && slugify(dto.name) });
    if (!section) throw new NotFoundException('Section not found');
    return section;
  }
}
