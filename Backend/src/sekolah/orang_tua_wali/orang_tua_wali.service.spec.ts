import { Test, TestingModule } from '@nestjs/testing';
import { OrangTuaService } from './orang_tua.service';

describe('OrangTuaService', () => {
  let service: OrangTuaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [OrangTuaService],
    }).compile();

    service = module.get<OrangTuaService>(OrangTuaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
