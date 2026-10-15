import { Test, TestingModule } from '@nestjs/testing';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { SearchHistoryController } from './search-history.controller';
import { SearchHistoryService } from '../../application/services/search-history.service';

describe('SearchHistoryController', () => {
  let controller: SearchHistoryController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SearchHistoryController],
      providers: [
        { provide: SearchHistoryService, useValue: {} },
        { provide: EventEmitter2, useValue: { emit: jest.fn() } },
      ],
    }).compile();

    controller = module.get<SearchHistoryController>(SearchHistoryController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
