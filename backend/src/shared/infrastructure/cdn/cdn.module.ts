import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ImageUrlInterceptor } from './image-url.interceptor';

@Module({
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: ImageUrlInterceptor,
    },
  ],
})
export class CdnModule {}
