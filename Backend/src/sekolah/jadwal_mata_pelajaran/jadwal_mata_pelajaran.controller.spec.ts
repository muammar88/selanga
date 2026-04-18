import { Test, TestingModule } from '@nestjs/testing';
import { JadwalMataPelajaranController } from './jadwal_mata_pelajaran.controller';
import { JadwalMataPelajaranService } from './jadwal_mata_pelajaran.service';

describe('JadwalMataPelajaranController', () => {
  let controller: JadwalMataPelajaranController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JadwalMataPelajaranController],
      providers: [JadwalMataPelajaranService],
    }).compile();

    controller = module.get<JadwalMataPelajaranController>(
      JadwalMataPelajaranController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
