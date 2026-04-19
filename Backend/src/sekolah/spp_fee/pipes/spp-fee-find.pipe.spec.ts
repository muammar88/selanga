import { NotFoundException } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { SppFee } from '../entities/spp-fee.entity';
import { SppFeeService } from '../spp-fee.service';
import { FindSppFeePipe } from './spp-fee-find.pipe';

describe('FindSppFeePipe', () => {
  let pipe: FindSppFeePipe;
  let service: SppFeeService;

  const mockSppFeeService = {
    findOne: jest.fn(),
  };

  const mockRequest = {
    user: { id: 1 },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FindSppFeePipe,
        {
          provide: REQUEST,
          useValue: mockRequest,
        },
        {
          provide: SppFeeService,
          useValue: mockSppFeeService,
        },
      ],
    }).compile();

    pipe = await module.resolve<FindSppFeePipe>(FindSppFeePipe);
    service = await module.resolve<SppFeeService>(SppFeeService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(pipe).toBeDefined();
  });

  it('should successfully transform and return an SPP fee', async () => {
    const mockSpp = { id: 10, sekolah_id: 1, level: 10 } as SppFee;
    mockSppFeeService.findOne.mockResolvedValue(mockSpp);

    const result = await pipe.transform('10');

    expect(service.findOne).toHaveBeenCalledWith(10, 1);
    expect(result).toEqual(mockSpp);
  });

  it('should throw NotFoundException if ID is not a number', async () => {
    await expect(pipe.transform('abc')).rejects.toThrow(NotFoundException);
    await expect(pipe.transform('abc')).rejects.toThrow(
      'Format ID SPP Fee tidak valid',
    );
  });

  it('should throw NotFoundException if SPP fee is not found', async () => {
    mockSppFeeService.findOne.mockResolvedValue(null);

    await expect(pipe.transform('99')).rejects.toThrow(NotFoundException);
    await expect(pipe.transform('99')).rejects.toThrow(
      'SPP Fee dengan ID 99 tidak ditemukan',
    );
  });
});
