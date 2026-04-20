import { Test, TestingModule } from '@nestjs/testing';
import { PpdbController } from './ppdb.controller';
import { PpdbService } from './ppdb.service';

describe('PpdbController', () => {
  let controller: PpdbController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PpdbController],
      providers: [PpdbService],
    }).compile();

    controller = module.get<PpdbController>(PpdbController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
