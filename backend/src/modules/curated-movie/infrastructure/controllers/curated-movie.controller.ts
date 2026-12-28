import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  NotFoundException,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { BILINGUAL_MOVIES, BilingualMoviesPort } from '@/modules/movie/domain';
import { IdsDto, ReorderDto } from '@/shared/dto/order.dto';
import { Roles, TierGuard } from '@/shared/infrastructure/auth/guards';
import {
  AddCuratedMovieDto,
  AddCuratedMovieUseCase,
  BulkAddCuratedMoviesUseCase,
  BulkAddDto,
  CuratedMoviesQuery,
  DeleteCuratedMoviesUseCase,
  GetCountrySectionsUseCase,
  GetCuratedMoviesUseCase,
  RefreshCuratedMovieUseCase,
  ReorderCuratedMoviesUseCase,
  UpdateCuratedMovieDto,
  UpdateCuratedMovieUseCase,
} from '../../application';
import type { CuratedMovie } from '../../domain';

const NO_LIST = { success: false, error: 'listKey is required' };

@Controller('curated-movies')
export class CuratedMovieController {
  constructor(
    private readonly getMovies: GetCuratedMoviesUseCase,
    private readonly getCountrySections: GetCountrySectionsUseCase,
    private readonly addMovie: AddCuratedMovieUseCase,
    private readonly bulkAdd: BulkAddCuratedMoviesUseCase,
    private readonly updateMovie: UpdateCuratedMovieUseCase,
    private readonly deleteMovies: DeleteCuratedMoviesUseCase,
    private readonly reorderMovies: ReorderCuratedMoviesUseCase,
    private readonly refreshMovie: RefreshCuratedMovieUseCase,
    @Inject(BILINGUAL_MOVIES) private readonly bilingual: BilingualMoviesPort,
  ) {}

  @UseGuards(TierGuard)
  @Get('sections/countries')
  async byCountry() {
    const { korea, china, usuk } = await this.getCountrySections.execute();
    return {
      success: true,
      data: { korea: korea.map(this.withFlag), china: china.map(this.withFlag), usuk: usuk.map(this.withFlag) },
    };
  }

  @UseGuards(TierGuard)
  @Get()
  async list(@Query() { listKey, activeOnly, page, limit }: CuratedMoviesQuery) {
    if (!listKey) return NO_LIST;
    const { items, total, totalPages } = await this.getMovies.execute(listKey, {
      activeOnly: activeOnly === 'true',
      page,
      limit,
    });
    return {
      success: true,
      data: items.map(this.withFlag),
      pagination: { total, page, limit: limit ?? total, totalPages },
    };
  }

  @Get('admin')
  @Roles('ADMIN')
  async listAll(@Query() { listKey }: CuratedMoviesQuery) {
    if (!listKey) return NO_LIST;
    return {
      success: true,
      data: (await this.getMovies.execute(listKey, { activeOnly: false })).items.map(this.withFlag),
    };
  }

  @Post()
  @Roles('ADMIN')
  async add(@Body() dto: AddCuratedMovieDto) {
    const result = await this.addMovie.execute(dto);
    if (result.isFailure) return { success: false, error: result.error.message };
    return { success: true, data: result.value, message: 'Movie added to curated list successfully' };
  }

  @Post('bulk')
  @Roles('ADMIN')
  async addAll(@Body() { movies }: BulkAddDto) {
    const data = await this.bulkAdd.execute(movies);
    return { success: true, data, message: `${data.addedCount} movies added to curated list successfully` };
  }

  @Post('bulk-delete')
  @Roles('ADMIN')
  async removeAll(@Body() { ids }: IdsDto) {
    await this.deleteMovies.execute(ids);
    return { success: true, message: 'Curated movies deleted successfully' };
  }

  @Put('reorder')
  @Roles('ADMIN')
  async reorder(@Body() { updates }: ReorderDto) {
    await this.reorderMovies.execute(updates);
    return { success: true, message: 'Curated movies reordered successfully' };
  }

  @Patch(':id')
  @Roles('ADMIN')
  async update(@Param('id') id: string, @Body() dto: UpdateCuratedMovieDto) {
    return {
      success: true,
      data: await this.updateMovie.execute(id, dto),
      message: 'Curated movie updated successfully',
    };
  }

  @Delete(':id')
  @Roles('ADMIN')
  async remove(@Param('id') id: string) {
    if (!(await this.deleteMovies.execute([id]))) throw new NotFoundException('Movie not found in curated list');
    return { success: true, message: 'Curated movie deleted successfully' };
  }

  @Post(':id/refresh')
  @Roles('ADMIN')
  async refresh(@Param('id') id: string) {
    const result = await this.refreshMovie.execute(id);
    if (result.isFailure) return { success: false, error: result.error.message };
    return { success: true, data: result.value, message: 'Movie metadata refreshed from source successfully' };
  }

  private readonly withFlag = (entry: CuratedMovie) => ({
    ...entry,
    isBilingual: !!entry.movie?.slug && this.bilingual.isBilingual(entry.movie.slug),
  });
}
