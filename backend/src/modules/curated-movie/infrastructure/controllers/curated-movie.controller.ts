import {
    Controller,
    Get,
    Post,
    Patch,
    Put,
    Delete,
    Body,
    Param,
    Query,
    UseGuards,
} from '@nestjs/common';
import {
    GetCuratedMoviesUseCase,
    AddCuratedMovieUseCase,
    UpdateCuratedMovieUseCase,
    DeleteCuratedMovieUseCase,
    ReorderCuratedMoviesUseCase,
    BulkAddCuratedMoviesUseCase,
    GetCountrySectionsUseCase,
    RefreshCuratedMovieUseCase,
} from '../../application';
import { RolesGuard, Roles } from '@/modules/auth/infrastructure/guards';
import { Public } from '@/modules/auth/infrastructure/decorators/public.decorator';

@Controller('curated-movies')
export class CuratedMovieController {
    constructor(
        private readonly getCuratedMoviesUseCase: GetCuratedMoviesUseCase,
        private readonly addCuratedMovieUseCase: AddCuratedMovieUseCase,
        private readonly updateCuratedMovieUseCase: UpdateCuratedMovieUseCase,
        private readonly deleteCuratedMovieUseCase: DeleteCuratedMovieUseCase,
        private readonly reorderCuratedMoviesUseCase: ReorderCuratedMoviesUseCase,
        private readonly bulkAddCuratedMoviesUseCase: BulkAddCuratedMoviesUseCase,
        private readonly getCountrySectionsUseCase: GetCountrySectionsUseCase,
        private readonly refreshCuratedMovieUseCase: RefreshCuratedMovieUseCase,
    ) { }

    // Admin: Bulk add movies to curated list
    @Post('bulk')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async bulkAddMovies(@Body() body: { movies: any[] }) {
        const result = await this.bulkAddCuratedMoviesUseCase.execute(body.movies);

        if (result.isFailure) {
            return { success: false, error: result.error?.message };
        }

        return {
            success: true,
            data: result.value,
            message: `${(result.value as any)?.addedCount || 0} movies added to curated list successfully`,
        };
    }

    // Public: Get country sections (combined)
    @Public()
    @Get('sections/countries')
    async getCountrySections() {
        const result = await this.getCountrySectionsUseCase.execute();

        if (result.isFailure) {
            return { success: false, error: result.error?.message };
        }

        return {
            success: true,
            data: result.value,
        };
    }

    // Public: Get curated movies by listKey
    @Public()
    @Get()
    async getCuratedMovies(
        @Query('listKey') listKey: string,
        @Query('activeOnly') activeOnly: string = 'true',
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        if (!listKey) {
            return { success: false, error: 'listKey is required' };
        }

        const pageNum = page ? parseInt(page, 10) : 1;
        const limitNum = limit ? parseInt(limit, 10) : undefined;

        const result = await this.getCuratedMoviesUseCase.execute(
            listKey, 
            activeOnly === 'true',
            pageNum,
            limitNum
        );

        if (result.isFailure) {
            return { success: false, error: result.error?.message };
        }

        return {
            success: true,
            data: result.value,
            pagination: (result as any).pagination,
        };
    }

    // Admin: Get all curated movies for a listKey (including inactive)
    @Get('admin')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async getAllCuratedMovies(@Query('listKey') listKey: string) {
        if (!listKey) {
            return { success: false, error: 'listKey is required' };
        }

        const result = await this.getCuratedMoviesUseCase.execute(listKey, false);

        if (result.isFailure) {
            return { success: false, error: result.error?.message };
        }

        return {
            success: true,
            data: result.value,
        };
    }

    // Admin: Add movie to curated list
    @Post()
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async addMovie(@Body() body: any) {
        const result = await this.addCuratedMovieUseCase.execute(body);

        if (result.isFailure) {
            return { success: false, error: result.error?.message };
        }

        return {
            success: true,
            data: result.value,
            message: 'Movie added to curated list successfully',
        };
    }

    // Admin: Update curated movie
    @Patch(':id')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async updateMovie(@Param('id') id: string, @Body() body: any) {
        const result = await this.updateCuratedMovieUseCase.execute(id, body);

        if (result.isFailure) {
            return { success: false, error: result.error?.message };
        }

        return {
            success: true,
            data: result.value,
            message: 'Curated movie updated successfully',
        };
    }

    // Admin: Delete curated movie
    @Delete(':id')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async deleteMovie(@Param('id') id: string) {
        const result = await this.deleteCuratedMovieUseCase.execute(id);

        if (result.isFailure) {
            return { success: false, error: result.error?.message };
        }

        return {
            success: true,
            message: 'Curated movie deleted successfully',
        };
    }

    // Admin: Reorder movies
    @Put('reorder')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async reorderMovies(@Body() body: { listKey: string; updates: { id: string; order: number }[] }) {
        const result = await this.reorderCuratedMoviesUseCase.execute(body);

        if (result.isFailure) {
            return { success: false, error: result.error?.message };
        }

        return {
            success: true,
            message: 'Curated movies reordered successfully',
        };
    }

    // Admin: Refresh a single curated movie's metadata from KKPhim
    @Post(':id/refresh')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async refreshMovie(@Param('id') id: string) {
        const result = await this.refreshCuratedMovieUseCase.execute(id);

        if (result.isFailure) {
            return { success: false, error: result.error?.message };
        }

        return {
            success: true,
            data: result.value,
            message: 'Movie metadata refreshed from source successfully',
        };
    }
}
