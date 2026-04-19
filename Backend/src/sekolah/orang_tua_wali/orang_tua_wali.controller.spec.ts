import { Test, TestingModule } from '@nestjs/testing';
import { OrangTuaController } from './orang_tua.controller';
import { OrangTuaService } from './orang_tua.service';

describe('OrangTuaController', () => {
  let controller: OrangTuaController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrangTuaController],
      providers: [OrangTuaService],
    }).compile();

    controller = module.get<OrangTuaController>(OrangTuaController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
