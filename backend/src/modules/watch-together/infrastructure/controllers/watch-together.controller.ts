import { Controller, Post, Body, Request, Get, Query, Param } from '@nestjs/common';
import { CreateRoomUseCase } from '../../application/use-cases/create-room.use-case';
import { GetRoomUseCase } from '../../application/use-cases/get-room.use-case';
import { CreateRoomDto } from '../../application/dto/create-room.dto';
import { Public } from '../../../auth/infrastructure/decorators/public.decorator';
import { User } from '@prisma/client';

import { GetPublicRoomsUseCase } from '../../application/use-cases/get-public-rooms.use-case';

@Controller('watch-together')
export class WatchTogetherController {
    constructor(
        private readonly createRoomUseCase: CreateRoomUseCase,
        private readonly getRoomUseCase: GetRoomUseCase,
        private readonly getPublicRoomsUseCase: GetPublicRoomsUseCase,
    ) { }

    @Post('rooms')
    async createRoom(@Request() req, @Body() dto: CreateRoomDto) {
        // Force ownerId to be the authenticated user
        const user = req.user;
        dto.ownerId = user.userId;
        return this.createRoomUseCase.execute(dto);
    }

    @Public()
    @Get('rooms')
    async getPublicRooms(@Query('limit') limit?: number) {
        const rooms = await this.getPublicRoomsUseCase.execute(limit ? Number(limit) : 20);
        return rooms.map(room => {
            const { password, ...safeRoom } = room as any;
            return safeRoom;
        });
    }

    @Public()
    @Get('rooms/:id')
    async getRoom(@Param('id') id: string) {
        const room = await this.getRoomUseCase.execute(id);
        if (room) {
            const { password, ...safeRoom } = room as any;
            return safeRoom;
        }
        return room;
    }
}
