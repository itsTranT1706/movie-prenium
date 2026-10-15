import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { SearchHistoryService } from './search-history.service';

describe('SearchHistoryService', () => {
  let service: SearchHistoryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SearchHistoryService, { provide: PrismaService, useValue: {} }],
    }).compile();

    service = module.get<SearchHistoryService>(SearchHistoryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
