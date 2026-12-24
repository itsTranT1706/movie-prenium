import {
  Controller,
  Get,
  Param,
  Patch,
  Body,
  Req,
  ForbiddenException,
  BadRequestException,
  UseGuards,
  Inject,
} from '@nestjs/common';

import { Roles } from '@/shared/infrastructure/auth/guards';
import { GetUserByIdUseCase, GetAllUsersUseCase } from '../../application';
import { UpdateUserProfileUseCase } from '../../application/use-cases/update-user-profile.use-case';
import { ChangePasswordUseCase } from '../../application/use-cases/change-password.use-case';
import { UpdateUserDto } from '../../application/dto/update-user.dto';
import { ChangePasswordDto } from '../../application/dto/change-password.dto';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { UserTierUpdatedEvent } from '@/shared/domain/events/user.events';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UserTier } from '@prisma/client';

@Controller('users')
export class UserController {
  constructor(
    private readonly getUserByIdUseCase: GetUserByIdUseCase,
    private readonly getAllUsersUseCase: GetAllUsersUseCase,
    private readonly updateUserProfileUseCase: UpdateUserProfileUseCase,
    private readonly changePasswordUseCase: ChangePasswordUseCase,
    private readonly prisma: PrismaService,
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @Get('admin/all')
  @Roles('ADMIN')
  async getAllUsers() {
    console.log('📡 [UserController] Admin fetching all users');
    const [users, coded] = await Promise.all([
      this.getAllUsersUseCase.execute(),
      this.prisma.user.findMany({ where: { watermarkCode: { not: null } }, select: { id: true, watermarkCode: true } }),
    ]);
    const codeOf = new Map(coded.map((u) => [u.id, u.watermarkCode]));
    return {
      success: true,
      data: users.map((user) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        role: user.role,
        tier: user.tier,
        // The code shown over DRM videos: finds the account behind a leaked recording.
        watermarkCode: codeOf.get(user.id) ?? null,
      })),
    };
  }

  @Get(':id')
  async getUserById(@Req() req: any, @Param('id') id: string) {
    const result = await this.getUserByIdUseCase.execute({ userId: id });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    const user = result.value;
    // Email and role are private: only the user themselves and admins see them.
    const canSeePrivate = req.user?.userId === user.id || req.user?.role === 'ADMIN';
    return {
      success: true,
      data: {
        id: user.id,
        name: user.name,
        avatar: user.avatar,
        backdrop: user.backdrop,
        bio: user.bio,
        gender: user.gender,
        createdAt: user.createdAt,
        ...(canSeePrivate ? { email: user.email, role: user.role } : {}),
      },
    };
  }

  @Patch(':id')
  async updateUserProfile(
    @Req() req: any,
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    // Authorization check: user can only update their own profile
    if (req.user.userId !== id) {
      throw new ForbiddenException('You can only update your own profile');
    }

    const result = await this.updateUserProfileUseCase.execute({
      userId: id,
      updateData: updateUserDto,
    });

    if (result.isFailure) {
      throw new BadRequestException(result.error.message);
    }

    const user = result.value;
    return {
      success: true,
      data: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        backdrop: user.backdrop,
        bio: user.bio,
        gender: user.gender,
        role: user.role,
        createdAt: user.createdAt,
      },
    };
  }

  @Patch(':id/password')
  async changePassword(
    @Req() req: any,
    @Param('id') id: string,
    @Body() changePasswordDto: ChangePasswordDto,
  ) {
    // Authorization check: user can only change their own password
    if (req.user.userId !== id) {
      throw new ForbiddenException('You can only change your own password');
    }

    const result = await this.changePasswordUseCase.execute({
      userId: id,
      currentPassword: changePasswordDto.currentPassword,
      newPassword: changePasswordDto.newPassword,
      currentSessionId: req.user.sessionId,
    });

    if (result.isFailure) {
      throw new BadRequestException(result.error.message);
    }

    return {
      success: true,
      message: 'Password changed successfully',
    };
  }

  @Patch('admin/:id/tier')
  @Roles('ADMIN')
  async updateUserTier(
    @Param('id') id: string,
    @Body() body: { tier: 'FREE' | 'PRO' },
  ) {
    const { tier } = body;
    if (tier !== 'FREE' && tier !== 'PRO') {
      throw new BadRequestException('Invalid tier');
    }

    console.log(
      `🔐 [UserController] Admin updating user ${id} tier to ${tier}`,
    );

    // 1. Update user tier in DB
    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: { tier: tier as UserTier },
    });

    // 2. Scan all session keys in Upstash Redis
    const keys = await this.redis.keys('session:*');
    for (const key of keys) {
      const sessionData = await this.redis.get(key);
      if (!sessionData) continue;

      let parsed: any;
      if (typeof sessionData === 'string') {
        try {
          parsed = JSON.parse(sessionData);
        } catch {
          continue;
        }
      } else {
        parsed = sessionData;
      }

      if (parsed && parsed.userId === id) {
        parsed.tier = tier;
        const ttl = await this.redis.ttl(key);
        const newTtl = ttl > 0 ? ttl : 900;
        await this.redis.set(key, JSON.stringify(parsed), { ex: newTtl });
        console.log(
          `⚡ [UserController] Updated session ${key} for user ${id}`,
        );
      }
    }

    // 3. Create a notification to trigger a real-time event for SSE (disguised as technical sync)
    this.eventEmitter.emit(
      'user.tier.updated',
      new UserTierUpdatedEvent(id, tier),
    );

    return {
      success: true,
      data: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        role: updatedUser.role,
        tier: updatedUser.tier,
      },
    };
  }
}
