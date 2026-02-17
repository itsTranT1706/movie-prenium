import { Controller, Post, Body, UseGuards, Request, Get, Query, Param } from '@nestjs/common';
import { CreateRoomUseCase } from '../../application/use-cases/create-room.use-case';
import { GetRoomUseCase } from '../../application/use-cases/get-room.use-case';
import { CreateRoomDto } from '../../application/dto/create-room.dto';
import { JwtAuthGuard } from '../../../auth/infrastructure/guards/jwt-auth.guard'; // Corrected path
import { User } from '@prisma/client';

import { GetPublicRoomsUseCase } from '../../application/use-cases/get-public-rooms.use-case';

@Controller('watch-together')
export class WatchTogetherController {
    constructor(
        private readonly createRoomUseCase: CreateRoomUseCase,
        private readonly getRoomUseCase: GetRoomUseCase,
        private readonly getPublicRoomsUseCase: GetPublicRoomsUseCase,
    ) { }

    @UseGuards(JwtAuthGuard)
    @Post('rooms')
    async createRoom(@Request() req, @Body() dto: CreateRoomDto) {
        // Force ownerId to be the authenticated user
        const user = req.user;
        dto.ownerId = user.userId;
        return this.createRoomUseCase.execute(dto);
    }

    @Get('rooms')
    async getPublicRooms(@Query('limit') limit?: number) {
        return this.getPublicRoomsUseCase.execute(limit ? Number(limit) : 20);
    }

    @Get('rooms/:id')
    async getRoom(@Param('id') id: string) {
        return this.getRoomUseCase.execute(id);
    }
}
