import { Test, TestingModule } from '@nestjs/testing';
import { PendaftarPpdbController } from './pendaftar_ppdb.controller';
import { PendaftarPpdbService } from './pendaftar_ppdb.service';

describe('PendaftarPpdbController', () => {
  let controller: PendaftarPpdbController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PendaftarPpdbController],
      providers: [PendaftarPpdbService],
    }).compile();

    controller = module.get<PendaftarPpdbController>(PendaftarPpdbController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
