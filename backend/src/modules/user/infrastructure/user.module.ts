import { Module } from '@nestjs/common';
import {
  ChangePasswordUseCase,
  GetUserByIdUseCase,
  UpdateUserProfileUseCase,
  UpdateUserTierUseCase,
} from '../application';
import { USER_REPOSITORY } from '../domain';
import { PrismaUserRepository } from './adapters/prisma-user.repository';
import { UserController } from './controllers/user.controller';

@Module({
  controllers: [UserController],
  providers: [
    GetUserByIdUseCase,
    UpdateUserProfileUseCase,
    ChangePasswordUseCase,
    UpdateUserTierUseCase,
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
  ],
  exports: [USER_REPOSITORY, GetUserByIdUseCase],
})
export class UserModule {}
