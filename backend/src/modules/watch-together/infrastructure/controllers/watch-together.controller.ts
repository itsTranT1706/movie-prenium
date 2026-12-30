import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import { UserRateLimit } from '@/shared/infrastructure/rate-limit';
import {
  CloseRoomUseCase,
  CreateRoomDto,
  CreateRoomUseCase,
  GetMyRoomsUseCase,
  GetPublicRoomsUseCase,
  GetRoomUseCase,
  RoomCodeParam,
  RoomsQuery,
} from '../../application';
import { toRoomCard, toRoomFor, toRoomView } from './room.presenter';

@UseGuards(TierGuard)
@Controller('watch-together')
export class WatchTogetherController {
  constructor(
    private readonly createRoom: CreateRoomUseCase,
    private readonly getPublicRooms: GetPublicRoomsUseCase,
    private readonly getMyRooms: GetMyRoomsUseCase,
    private readonly getRoom: GetRoomUseCase,
    private readonly closeRoom: CloseRoomUseCase,
  ) {}

  @Post('rooms')
  @UserRateLimit('room-create', { limit: 5, windowSec: 60 }, { limit: 50, windowSec: 86_400 })
  async create(@CurrentUser() { userId }: AuthenticatedUser, @Body() dto: CreateRoomDto) {
    return { success: true, data: toRoomView(await this.createRoom.execute(userId, dto)) };
  }

  @Get('rooms')
  async listPublic(@Query() { limit }: RoomsQuery) {
    return { success: true, data: (await this.getPublicRooms.execute(limit)).map(toRoomCard) };
  }

  @Get('my-rooms')
  async listMine(@CurrentUser() { userId }: AuthenticatedUser, @Query() { limit }: RoomsQuery) {
    return { success: true, data: (await this.getMyRooms.execute(userId, limit)).map(toRoomCard) };
  }

  /** A code has six digits: without a limit, all of them could be tried to find private rooms. */
  @Get('rooms/code/:publicCode')
  @UserRateLimit('room-code', { limit: 20, windowSec: 60 })
  async getByCode(@CurrentUser() user: AuthenticatedUser | undefined, @Param() { publicCode }: RoomCodeParam) {
    return { success: true, data: toRoomFor(user?.userId, await this.getRoom.execute({ publicCode })) };
  }

  @Get('rooms/:id')
  async get(@CurrentUser() user: AuthenticatedUser | undefined, @Param('id') id: string) {
    return { success: true, data: toRoomFor(user?.userId, await this.getRoom.execute({ id })) };
  }

  @Delete('rooms/:id')
  async close(@Param('id') id: string, @CurrentUser() { userId }: AuthenticatedUser): Promise<void> {
    await this.closeRoom.execute(id, userId);
  }
}
