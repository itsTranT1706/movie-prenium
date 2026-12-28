import { Module } from '@nestjs/common';
import { OBJECT_STORAGE } from '@/shared/ports';
import { B2Service } from './b2.service';

@Module({
  providers: [{ provide: OBJECT_STORAGE, useClass: B2Service }],
  exports: [OBJECT_STORAGE],
})
export class B2Module {}
