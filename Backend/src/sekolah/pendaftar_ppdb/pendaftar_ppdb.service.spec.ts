import { Test, TestingModule } from '@nestjs/testing';
import { PendaftarPpdbService } from './pendaftar_ppdb.service';

describe('PendaftarPpdbService', () => {
  let service: PendaftarPpdbService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PendaftarPpdbService],
    }).compile();

    service = module.get<PendaftarPpdbService>(PendaftarPpdbService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
