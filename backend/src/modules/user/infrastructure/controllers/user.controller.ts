import { BadRequestException, Body, Controller, ForbiddenException, Get, Param, Patch } from '@nestjs/common';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser, OptionalUser } from '@/shared/infrastructure/auth/decorators';
import { Roles } from '@/shared/infrastructure/auth/guards';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { UserRateLimit } from '@/shared/infrastructure/rate-limit';
import {
  ChangePasswordDto,
  ChangePasswordUseCase,
  GetUserByIdUseCase,
  UpdateTierDto,
  UpdateUserDto,
  UpdateUserProfileUseCase,
  UpdateUserTierUseCase,
} from '../../application';
import { toAccount, toPublicProfile } from './user.presenter';

@Controller('users')
export class UserController {
  constructor(
    private readonly getUserByIdUseCase: GetUserByIdUseCase,
    private readonly updateUserProfileUseCase: UpdateUserProfileUseCase,
    private readonly changePasswordUseCase: ChangePasswordUseCase,
    private readonly updateUserTierUseCase: UpdateUserTierUseCase,
    private readonly prisma: PrismaService,
  ) {}

  @Get('admin/all')
  @Roles('ADMIN')
  async getAllUsers() {
    // `watermarkCode` is the code shown over videos: it finds the account behind a leaked recording.
    const users = await this.prisma.user.findMany({
      select: { id: true, email: true, name: true, avatar: true, role: true, tier: true, watermarkCode: true },
    });
    return { success: true, data: users };
  }

  @Patch('admin/:id/tier')
  @Roles('ADMIN')
  async updateUserTier(@Param('id') id: string, @Body() { tier }: UpdateTierDto) {
    return { success: true, data: await this.updateUserTierUseCase.execute(id, tier) };
  }

  @Get(':id')
  async getUserById(@OptionalUser() viewer: AuthenticatedUser | undefined, @Param('id') id: string) {
    const result = await this.getUserByIdUseCase.execute({ userId: id });
    if (result.isFailure) return { success: false, error: result.error.message };
    const user = result.value;
    // Email and role are private: only the user themselves and admins see them.
    const canSeePrivate = viewer?.userId === user.id || viewer?.role === 'ADMIN';
    return {
      success: true,
      data: { ...toPublicProfile(user), ...(canSeePrivate ? { email: user.email, role: user.role } : {}) },
    };
  }

  @Patch(':id')
  async updateUserProfile(
    @CurrentUser() viewer: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
  ) {
    if (viewer.userId !== id) throw new ForbiddenException('You can only update your own profile');
    const result = await this.updateUserProfileUseCase.execute({ userId: id, updateData: dto });
    if (result.isFailure) throw new BadRequestException(result.error.message);
    return { success: true, data: toAccount(result.value) };
  }

  @Patch(':id/password')
  @UserRateLimit('change-password', { limit: 5, windowSec: 15 * 60 })
  async changePassword(
    @CurrentUser() viewer: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: ChangePasswordDto,
  ) {
    if (viewer.userId !== id) throw new ForbiddenException('You can only change your own password');
    const result = await this.changePasswordUseCase.execute({ userId: id, ...dto, currentSessionId: viewer.sessionId });
    if (result.isFailure) throw new BadRequestException(result.error.message);
    return { success: true, message: 'Password changed successfully' };
  }
}
