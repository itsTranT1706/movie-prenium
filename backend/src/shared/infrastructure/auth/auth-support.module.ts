import { Global, Module } from '@nestjs/common';
import { SESSIONS } from '@/shared/ports';
import { SessionService } from './session.service';

/** Sessions are read by the auth guard, the room gateway and the user module alike. */
@Global()
@Module({
  providers: [{ provide: SESSIONS, useClass: SessionService }],
  exports: [SESSIONS],
})
export class AuthSupportModule {}
