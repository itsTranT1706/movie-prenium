import { Global, Module } from '@nestjs/common';
import { RATE_LIMITER } from '@/shared/ports';
import { RateLimiterService } from './rate-limiter.service';

@Global()
@Module({
  providers: [{ provide: RATE_LIMITER, useClass: RateLimiterService }],
  exports: [RATE_LIMITER],
})
export class RateLimitModule {}
