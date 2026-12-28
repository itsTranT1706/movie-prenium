import { Controller, Get, Inject, NotFoundException, Param, Query, UseGuards } from '@nestjs/common';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import { IProductionCompanyRepository, PRODUCTION_COMPANY_REPOSITORY } from '../../domain';
import { NamedPageQuery } from '../../application';
import { MoviePresenter } from './movie.presenter';

@UseGuards(TierGuard)
@Controller('movies')
export class ProductionCompanyController {
  constructor(
    @Inject(PRODUCTION_COMPANY_REPOSITORY) private readonly companies: IProductionCompanyRepository,
    private readonly present: MoviePresenter,
  ) {}

  @Get('production-companies/list')
  async list(@Query() { search = '', page, limit }: NamedPageQuery) {
    const [data, total] = await Promise.all([
      this.companies.list(search, limit, (page - 1) * limit),
      this.companies.countMatching(search),
    ]);
    return { success: true, data, pagination: { total, page, totalPages: Math.ceil(total / limit), limit } };
  }

  @Get('production-company/:companyId')
  async get(@Param('companyId') companyId: string) {
    const company = await this.companies.findByIdOrExternalIdWithMovies(companyId);
    if (!company) throw new NotFoundException('Production company not found');
    return { success: true, data: { ...company, movies: company.movies.map(this.present.card) } };
  }
}
