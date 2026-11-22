import { NotFoundException } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { JadwalMataPelajaranService } from '../jadwal-mata-pelajaran.service';
import { FindJadwalMataPelajaranPipe } from './jadwal-mata-pelajaran-find.pipe';

describe('FindJadwalMataPelajaranPipe', () => {
  let pipe: FindJadwalMataPelajaranPipe;
  let service: JadwalMataPelajaranService;

  const mockJadwalMataPelajaranService = {
    findOne: jest.fn(),
  };

  const mockRequest = {
    user: {
      id: 8,
      role: 'pegawai',
      sekolah_id: 1,
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FindJadwalMataPelajaranPipe,
        {
          provide: JadwalMataPelajaranService,
          useValue: mockJadwalMataPelajaranService,
        },
        {
          provide: REQUEST,
          useValue: mockRequest,
        },
      ],
    }).compile();

    pipe = await module.resolve<FindJadwalMataPelajaranPipe>(
      FindJadwalMataPelajaranPipe,
    );
    service = module.get<JadwalMataPelajaranService>(
      JadwalMataPelajaranService,
    );
  });

  it('should be defined', () => {
    expect(pipe).toBeDefined();
  });

  describe('transform', () => {
    it('should return data if subject schedule is found', async () => {
      const mockResult = { data: { id: 1 } };
      mockJadwalMataPelajaranService.findOne.mockResolvedValue(mockResult);

      const result = await pipe.transform('1');

      expect(result).toBe(mockResult.data);
      expect(service.findOne).toHaveBeenCalledWith(1, 1, {
        role: 'pegawai',
        pegawai_id: 8,
      });
    });

    it('should throw NotFoundException if ID is not a number', async () => {
      await expect(pipe.transform('abc')).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if subject schedule is not found', async () => {
      // service.findOne handles the throw in our latest implementation,
      // but the pipe also awaits it.
      // In the implementation I wrote, service.findOne throws NotFoundException.
      mockJadwalMataPelajaranService.findOne.mockRejectedValue(
        new NotFoundException(),
      );

      await expect(pipe.transform('99')).rejects.toThrow(NotFoundException);
    });
  });
});
