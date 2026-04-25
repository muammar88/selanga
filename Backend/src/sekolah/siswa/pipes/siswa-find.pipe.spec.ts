import { NotFoundException } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { SiswaService } from '../siswa.service';
import { FindSiswaPipe } from './siswa-find.pipe';

describe('FindSiswaPipe', () => {
  let pipe: FindSiswaPipe;
  let service: SiswaService;

  const mockSiswaService = {
    findOne: jest.fn(),
  };

  const mockRequest = {
    user: { id: 1 },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FindSiswaPipe,
        {
          provide: REQUEST,
          useValue: mockRequest,
        },
        {
          provide: SiswaService,
          useValue: mockSiswaService,
        },
      ],
    }).compile();

    pipe = await module.resolve<FindSiswaPipe>(FindSiswaPipe);
    service = module.get<SiswaService>(SiswaService);
  });

  it('should be defined', () => {
    expect(pipe).toBeDefined();
  });

  it('should return a siswa if found', async () => {
    const mockSiswa = { id: 1, name: 'Siswa Test' };
    mockSiswaService.findOne.mockResolvedValue(mockSiswa);

    const result = await pipe.transform('1');
    expect(result).toEqual(mockSiswa);
    expect(service.findOne).toHaveBeenCalledWith(1, 1);
  });

  it('should throw NotFoundException if ID is not a number', async () => {
    await expect(pipe.transform('abc')).rejects.toThrow(NotFoundException);
    await expect(pipe.transform('abc')).rejects.toThrow(
      'Format ID Siswa tidak valid',
    );
  });

  it('should throw NotFoundException if siswa is not found', async () => {
    mockSiswaService.findOne.mockResolvedValue(null);

    await expect(pipe.transform('99')).rejects.toThrow(NotFoundException);
    await expect(pipe.transform('99')).rejects.toThrow(
      'Siswa dengan ID 99 tidak ditemukan',
    );
  });
});
