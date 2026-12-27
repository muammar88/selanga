import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { WaktuKerjaService } from '../waktu-kerja.service';
import { FindWaktuKerjaPipe } from './waktu-kerja-find.pipe';

describe('FindWaktuKerjaPipe', () => {
  let pipe: FindWaktuKerjaPipe;
  let service: WaktuKerjaService;

  const mockWaktuKerjaService = {
    findOne: jest.fn(),
  };

  const mockRequest = {
    user: { id: 1, sekolah_id: 1 },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FindWaktuKerjaPipe,
        {
          provide: 'REQUEST',
          useValue: mockRequest,
        },
        {
          provide: WaktuKerjaService,
          useValue: mockWaktuKerjaService,
        },
      ],
    }).compile();

    pipe = await module.resolve<FindWaktuKerjaPipe>(FindWaktuKerjaPipe);
    service = module.get<WaktuKerjaService>(WaktuKerjaService);
  });

  it('should be defined', () => {
    expect(pipe).toBeDefined();
  });

  it('should return a waktu_kerja if found', async () => {
    const mockWaktuKerja = { id: 1, name: 'WK Test' };
    mockWaktuKerjaService.findOne.mockResolvedValue(mockWaktuKerja);

    const result = await pipe.transform('1');
    expect(result).toEqual(mockWaktuKerja);
    expect(service.findOne).toHaveBeenCalledWith(1, 1);
  });

  it('should throw NotFoundException if id is invalid format', async () => {
    await expect(pipe.transform('abc')).rejects.toThrow(NotFoundException);
    await expect(pipe.transform('abc')).rejects.toThrow(
      'Format ID waktu kerja tidak valid',
    );
  });

  it('should throw NotFoundException if waktu_kerja is not found', async () => {
    mockWaktuKerjaService.findOne.mockResolvedValue(null);

    await expect(pipe.transform('99')).rejects.toThrow(NotFoundException);
    await expect(pipe.transform('99')).rejects.toThrow(
      'Waktu kerja dengan ID 99 tidak ditemukan',
    );
  });
});
