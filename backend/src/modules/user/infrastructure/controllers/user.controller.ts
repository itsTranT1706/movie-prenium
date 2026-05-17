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
} from '@nestjs/common';
import { JwtAuthGuard } from '@/modules/auth/infrastructure/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '@/modules/auth/infrastructure/guards/roles.guard';
import { GetUserByIdUseCase, GetAllUsersUseCase } from '../../application';
import { UpdateUserProfileUseCase } from '../../application/use-cases/update-user-profile.use-case';
import { ChangePasswordUseCase } from '../../application/use-cases/change-password.use-case';
import { UpdateUserDto } from '../../application/dto/update-user.dto';
import { ChangePasswordDto } from '../../application/dto/change-password.dto';

@Controller('users')
export class UserController {
  constructor(
    private readonly getUserByIdUseCase: GetUserByIdUseCase,
    private readonly getAllUsersUseCase: GetAllUsersUseCase,
    private readonly updateUserProfileUseCase: UpdateUserProfileUseCase,
    private readonly changePasswordUseCase: ChangePasswordUseCase,
  ) {}

  @Get('admin/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  async getAllUsers() {
    console.log('📡 [UserController] Admin fetching all users');
    const users = await this.getAllUsersUseCase.execute();
    return {
      success: true,
      data: users.map((user) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        role: user.role,
      })),
    };
  }

  @Get(':id')
  async getUserById(@Param('id') id: string) {
    console.log('📡 [UserController] Getting user by id:', id);
    const result = await this.getUserByIdUseCase.execute({ userId: id });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    const user = result.value;
    const response = {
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
    console.log('✅ [UserController] Returning user data:', response);
    return response;
  }

  @Patch(':id')
  async updateUserProfile(
    @Req() req: any,
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    console.log('📝 [UserController] Updating user profile:', {
      id,
      updateData: updateUserDto,
    });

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
    const response = {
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
    console.log('✅ [UserController] Profile updated:', response);
    return response;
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
    });

    if (result.isFailure) {
      throw new BadRequestException(result.error.message);
    }

    return {
      success: true,
      message: 'Password changed successfully',
    };
  }
}
