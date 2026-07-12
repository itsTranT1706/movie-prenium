import { Module, Global } from '@nestjs/common';
import { PASSWORD_SERVICE } from '../../ports/password.port';
import { BcryptPasswordService } from './bcrypt-password.service';

@Global()
@Module({
  providers: [
    {
      provide: PASSWORD_SERVICE,
      useClass: BcryptPasswordService,
    },
  ],
  exports: [PASSWORD_SERVICE],
})
export class CryptoModule {}
