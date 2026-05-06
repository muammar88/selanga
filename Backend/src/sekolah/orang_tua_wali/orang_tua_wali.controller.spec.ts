import { Test, TestingModule } from '@nestjs/testing';
import { OrangTuaWaliController } from './orang_tua_wali.controller';
import { OrangTuaWaliService } from './orang_tua_wali.service';

describe('OrangTuaWaliController', () => {
  let controller: OrangTuaWaliController;

  const mockOrangTuaWaliService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    getOptions: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrangTuaWaliController],
      providers: [
        { provide: OrangTuaWaliService, useValue: mockOrangTuaWaliService },
      ],
    }).compile();

    controller = await module.resolve<OrangTuaWaliController>(OrangTuaWaliController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
