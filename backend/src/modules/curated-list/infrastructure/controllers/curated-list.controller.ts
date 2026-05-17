import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Body,
    Param,
    Query,
    UseGuards,
    Put,
} from '@nestjs/common';
import {
    GetCuratedListsUseCase,
    CreateCuratedListUseCase,
    UpdateCuratedListUseCase,
    DeleteCuratedListUseCase,
    ReorderCuratedListsUseCase,
} from '../../application';
import { RolesGuard, Roles } from '@/modules/auth/infrastructure/guards';
import { Public } from '@/modules/auth/infrastructure/decorators/public.decorator';

@Controller('curated-lists')
export class CuratedListController {
    constructor(
        private readonly getCuratedListsUseCase: GetCuratedListsUseCase,
        private readonly createCuratedListUseCase: CreateCuratedListUseCase,
        private readonly updateCuratedListUseCase: UpdateCuratedListUseCase,
        private readonly deleteCuratedListUseCase: DeleteCuratedListUseCase,
        private readonly reorderCuratedListsUseCase: ReorderCuratedListsUseCase,
    ) { }

    private mapToPlain(list: any) {
        if (!list) return null;
        // Handle both entity class (with getters) and raw object (with _id/props)
        // This is a defensive approach to ensure we always get a plain object
        const id = list.id || list._id;
        const p = list.props || list; // If it's the entity, we might need props, but getters are better

        return {
            id: id,
            key: list.key || p.key,
            title: list.title || p.title,
            layoutType: list.layoutType || p.layoutType,
            description: list.description || p.description,
            isActive: typeof list.isActive !== 'undefined' ? list.isActive : p.isActive,
            order: typeof list.order !== 'undefined' ? list.order : p.order,
            moviesCount: typeof list.moviesCount !== 'undefined' ? list.moviesCount : p.moviesCount,
            createdAt: list.createdAt || p.createdAt,
            updatedAt: list.updatedAt || p.updatedAt,
        };
    }

    @Public()
    @Get()
    async getCuratedLists(@Query('activeOnly') activeOnly: string = 'true') {
        const result = await this.getCuratedListsUseCase.execute(activeOnly === 'true');
        if (result.isFailure) return { success: false, error: result.error?.message };
        return { 
            success: true, 
            debug_v: 'v1.2',
            data: result.value!.map(l => this.mapToPlain(l)) 
        };
    }

    @Get('admin')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async getAllCuratedLists() {
        const result = await this.getCuratedListsUseCase.execute(false);
        if (result.isFailure) return { success: false, error: result.error?.message };
        return { 
            success: true, 
            debug_v: 'v1.2',
            data: result.value!.map(l => this.mapToPlain(l)) 
        };
    }

    @Post()
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async createList(@Body() body: any) {
        const result = await this.createCuratedListUseCase.execute(body);
        if (result.isFailure) return { success: false, error: result.error?.message };
        return { 
            success: true, 
            data: this.mapToPlain(result.value!) 
        };
    }

    @Patch(':id')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async updateList(@Param('id') id: string, @Body() body: any) {
        const result = await this.updateCuratedListUseCase.execute(id, body);
        if (result.isFailure) return { success: false, error: result.error?.message };
        return { 
            success: true, 
            data: this.mapToPlain(result.value!) 
        };
    }

    @Delete(':id')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async deleteList(@Param('id') id: string) {
        const result = await this.deleteCuratedListUseCase.execute(id);
        if (result.isFailure) return { success: false, error: result.error?.message };
        return { success: true, message: 'Deleted successfully' };
    }

    @Put('reorder')
    @UseGuards(RolesGuard)
    @Roles('ADMIN')
    async reorderLists(@Body() body: { updates: { id: string; order: number }[] }) {
        const result = await this.reorderCuratedListsUseCase.execute(body.updates);
        if (result.isFailure) return { success: false, error: result.error?.message };
        return { success: true, message: 'Reordered successfully' };
    }
}
