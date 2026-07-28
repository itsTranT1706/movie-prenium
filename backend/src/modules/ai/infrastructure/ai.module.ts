import { Module } from '@nestjs/common';
import {
  AI_RECOMMENDATION,
  CONTENT_ANALYSIS,
  NATURAL_LANGUAGE,
} from '../domain';
import { StubAIAdapter } from './adapters';
import { QdrantAIAdapter } from './adapters/qdrant-ai.adapter';
import { MovieModule } from '../../movie/infrastructure/movie.module';
import { PrismaModule } from '@/shared/infrastructure/prisma/prisma.module';

@Module({
  imports: [PrismaModule, MovieModule],
  providers: [
    {
      provide: AI_RECOMMENDATION,
      useClass: QdrantAIAdapter,
    },
  ],
  exports: [
    AI_RECOMMENDATION,
  ],
})
export class AIModule {}
