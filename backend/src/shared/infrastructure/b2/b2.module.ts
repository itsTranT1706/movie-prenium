import { Module } from '@nestjs/common';
import { B2Provider, B2_PROVIDER } from './b2.provider';
import { B2Service } from './b2.service';

@Module({
  providers: [B2Provider, B2Service],
  exports: [B2_PROVIDER, B2Service],
})
export class B2Module {}
