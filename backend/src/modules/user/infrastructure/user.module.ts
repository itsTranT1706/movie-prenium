import { Module } from '@nestjs/common';
import { USER_REPOSITORY } from '../domain';
import { GetUserByIdUseCase, GetAllUsersUseCase } from '../application';
import { UpdateUserProfileUseCase } from '../application/use-cases/update-user-profile.use-case';
import { ChangePasswordUseCase } from '../application/use-cases/change-password.use-case';
import { SessionRevocationService } from '@/shared/infrastructure/auth/session-revocation.service';
import { PrismaUserRepository } from './adapters';
import { UserController } from './controllers';

@Module({
  imports: [],
  controllers: [UserController],
  providers: [
    // Use Cases
    GetUserByIdUseCase,
    GetAllUsersUseCase,
    UpdateUserProfileUseCase,
    ChangePasswordUseCase,
    SessionRevocationService,
    // Repository binding (Port -> Adapter)
    {
      provide: USER_REPOSITORY,
      useClass: PrismaUserRepository,
    },
  ],
  exports: [USER_REPOSITORY, GetUserByIdUseCase, SessionRevocationService],
})
export class UserModule {}
