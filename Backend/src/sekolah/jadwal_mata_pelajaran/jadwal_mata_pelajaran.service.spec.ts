import { Test, TestingModule } from '@nestjs/testing';
import { JadwalMataPelajaranService } from './jadwal_mata_pelajaran.service';

describe('JadwalMataPelajaranService', () => {
  let service: JadwalMataPelajaranService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [JadwalMataPelajaranService],
    }).compile();

    service = module.get<JadwalMataPelajaranService>(
      JadwalMataPelajaranService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
