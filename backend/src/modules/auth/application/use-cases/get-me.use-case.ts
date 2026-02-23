import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { User, USER_REPOSITORY, UserRepositoryPort } from '@/modules/user/domain';
import { TokenPayload } from '../../domain';

@Injectable()
export class GetMeUseCase {
    constructor(
        @Inject(USER_REPOSITORY)
        private readonly userRepository: UserRepositoryPort,
    ) { }

    async execute(payload: TokenPayload): Promise<Result<User>> {
        const user = await this.userRepository.findById(payload.userId);
        if (!user) {
            return Result.fail(new Error('User not found'));
        }
        return Result.ok(user);
    }
}
