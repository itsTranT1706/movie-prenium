import { Injectable, Inject } from '@nestjs/common';
import { USER_REPOSITORY, UserRepositoryPort } from '../../domain';

@Injectable()
export class GetAllUsersUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
  ) {}

  async execute() {
    return this.userRepository.findAll();
  }
}
