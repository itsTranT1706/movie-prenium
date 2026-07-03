import { PrismaService } from '@/shared/infrastructure/prisma';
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
    BulkDeleteCuratedMoviesUseCase,
} from '../../application';
import { RolesGuard, Roles, TierGuard, JwtAuthGuard } from '@/modules/auth/infrastructure/guards';
import { BilingualCacheService } from '@/modules/movie/infrastructure/services/bilingual-cache.service';

// @UseGuards(TierGuard)
@UseGuards(JwtAuthGuard, RolesGuard)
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
        private readonly bulkDeleteCuratedMoviesUseCase: BulkDeleteCuratedMoviesUseCase,
        private readonly prisma: PrismaService,
        private readonly bilingualCacheService: BilingualCacheService,
    ) { }

    private async enrichMoviesWithBilingualFlag(movies: any[]) {
        if (!movies || movies.length === 0) return movies;
        
        return movies.map(m => {
            const slug = m.slug || m.movie?.slug;
            const isBilingual = slug ? this.bilingualCacheService.isBilingual(slug) : false;
            return {
                ...m,
                isBilingual: m.isBilingual || isBilingual || false
            };
        });
    }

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

    // Admin: Bulk delete movies from curated list
    @Post('bulk-delete')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async bulkDeleteMovies(@Body() body: { ids: string[] }) {
        const result = await this.bulkDeleteCuratedMoviesUseCase.execute(body.ids);

        if (result.isFailure) {
            return { success: false, error: result.error?.message };
        }

        return {
            success: true,
            message: 'Curated movies deleted successfully',
        };
    }

    // Public: Get country sections (combined)
    @Get('sections/countries')
    async getCountrySections() {
        const result = await this.getCountrySectionsUseCase.execute();

        if (result.isFailure) {
            return { success: false, error: result.error?.message };
        }

        const enrichedKorea = await this.enrichMoviesWithBilingualFlag(result.value!.korea);
        const enrichedChina = await this.enrichMoviesWithBilingualFlag(result.value!.china);
        const enrichedUsuk = await this.enrichMoviesWithBilingualFlag(result.value!.usuk);

        return {
            success: true,
            data: {
                korea: enrichedKorea,
                china: enrichedChina,
                usuk: enrichedUsuk,
            },
        };
    }

    // Public: Get curated movies by listKey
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

        const enrichedData = await this.enrichMoviesWithBilingualFlag(result.value as any[]);

        return {
            success: true,
            data: enrichedData,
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

        const enrichedData = await this.enrichMoviesWithBilingualFlag(result.value as any[]);

        return {
            success: true,
            data: enrichedData,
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
