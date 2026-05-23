import {
  Controller,
  Post,
  Body,
  Request,
  Get,
  Query,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard, RolesGuard, TierGuard } from '@/modules/auth/infrastructure/guards';
import { CreateRoomUseCase } from '../../application/use-cases/create-room.use-case';
import { GetRoomUseCase } from '../../application/use-cases/get-room.use-case';
import { CreateRoomDto } from '../../application/dto/create-room.dto';
import { PublicRoomResponseDto } from '../../application/dto/public-room-response.dto';
import { GetRoomByCodeUseCase } from '../../application/use-cases/get-room-by-code.use-case';
import { User } from '@prisma/client';

import { GetPublicRoomsUseCase } from '../../application/use-cases/get-public-rooms.use-case';
import { GetMyRoomsUseCase } from '../../application/use-cases/get-my-rooms.use-case';
import { DeleteRoomUseCase } from '../../application/use-cases/delete-room.use-case';

// @UseGuards(TierGuard)
@UseGuards(JwtAuthGuard, RolesGuard)

@Controller('watch-together')
export class WatchTogetherController {
  constructor(
    private readonly createRoomUseCase: CreateRoomUseCase,
    private readonly getRoomUseCase: GetRoomUseCase,
    private readonly getRoomByCodeUseCase: GetRoomByCodeUseCase,
    private readonly getPublicRoomsUseCase: GetPublicRoomsUseCase,
    private readonly getMyRoomsUseCase: GetMyRoomsUseCase,
    private readonly deleteRoomUseCase: DeleteRoomUseCase,
  ) {}

  @Delete('rooms/:id')
  async deleteRoom(@Request() req, @Param('id') id: string) {
    const user = req.user;
    return this.deleteRoomUseCase.execute(id, user.userId);
  }

  @Get('my-rooms')
  async getMyRooms(@Request() req, @Query('limit') limit?: number) {
    const user = req.user;
    const rooms = await this.getMyRoomsUseCase.execute(
      user.userId,
      limit ? Number(limit) : 20,
    );
    return {
      success: true,
      data: rooms.map((room) => new PublicRoomResponseDto(room)),
    };
  }

  @Post('rooms')
  async createRoom(@Request() req, @Body() dto: CreateRoomDto) {
    // Force ownerId to be the authenticated user
    const user = req.user;
    dto.ownerId = user.userId;
    const room = await this.createRoomUseCase.execute(dto);
    return {
      success: true,
      data: room,
    };
  }

  @Get('rooms')
  async getPublicRooms(@Query('limit') limit?: number) {
    const rooms = await this.getPublicRoomsUseCase.execute(
      limit ? Number(limit) : 20,
    );
    return {
      success: true,
      data: rooms.map((room) => new PublicRoomResponseDto(room)),
    };
  }

  @Get('rooms/code/:publicCode')
  async getRoomByCode(@Param('publicCode') publicCode: string) {
    const room = await this.getRoomByCodeUseCase.execute(publicCode);
    if (room) {
      const { password, ...safeRoom } = room as any;
      return {
        success: true,
        data: safeRoom,
      };
    }
    return {
      success: true,
      data: room,
    };
  }

  @Get('rooms/:id')
  async getRoom(@Param('id') id: string) {
    const room = await this.getRoomUseCase.execute(id);
    if (room) {
      const { password, ...safeRoom } = room as any;
      return {
        success: true,
        data: safeRoom,
      };
    }
    return {
      success: true,
      data: room,
    };
  }
}
