import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PegawaiService } from '../pegawai.service';
import { FindPegawaiPipe } from './pegawai-find.pipe';

describe('FindPegawaiPipe', () => {
  let pipe: FindPegawaiPipe;
  let service: PegawaiService;

  const mockPegawaiService = {
    findOne: jest.fn(),
  };

  const mockRequest = {
    user: { id: 99, sekolah_id: 1 },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FindPegawaiPipe,
        {
          provide: 'REQUEST',
          useValue: mockRequest,
        },
        {
          provide: PegawaiService,
          useValue: mockPegawaiService,
        },
      ],
    }).compile();

    pipe = await module.resolve<FindPegawaiPipe>(FindPegawaiPipe);
    service = module.get<PegawaiService>(PegawaiService);
  });

  it('should be defined', () => {
    expect(pipe).toBeDefined();
  });

  it('should return a school if found', async () => {
    const mockPegawai = { id: 1, name: 'SD Test' };
    mockPegawaiService.findOne.mockResolvedValue(mockPegawai);

    const result = await pipe.transform('1');
    expect(result).toEqual({ ...mockPegawai, sekolah_id: 1 });
    expect(service.findOne).toHaveBeenCalledWith(1, 1);
  });

  it('should throw NotFoundException if ID is not a number', async () => {
    await expect(pipe.transform('abc')).rejects.toThrow(NotFoundException);
    await expect(pipe.transform('abc')).rejects.toThrow(
      'Format ID Pegawai tidak valid',
    );
  });

  it('should throw NotFoundException if school is not found', async () => {
    mockPegawaiService.findOne.mockResolvedValue(null);

    await expect(pipe.transform('99')).rejects.toThrow(NotFoundException);
    await expect(pipe.transform('99')).rejects.toThrow(
      'Pegawai dengan ID 99 tidak ditemukan',
    );
  });
});
