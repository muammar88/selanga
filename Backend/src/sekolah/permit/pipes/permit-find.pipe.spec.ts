import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PermitService } from '../permit.service';
import { FindPermitPipe } from './permit-find.pipe';

describe('FindPermitPipe', () => {
  let pipe: FindPermitPipe;
  let service: PermitService;

  const mockPermitService = {
    findOne: jest.fn(),
  };

  const mockRequest = {
    user: { id: 1 },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FindPermitPipe,
        {
          provide: 'REQUEST',
          useValue: mockRequest,
        },
        {
          provide: PermitService,
          useValue: mockPermitService,
        },
      ],
    }).compile();

    pipe = await module.resolve<FindPermitPipe>(FindPermitPipe);
    service = module.get<PermitService>(PermitService);
  });

  it('should be defined', () => {
    expect(pipe).toBeDefined();
  });

  it('should return a permit if found', async () => {
    const mockPermit = { id: 1, sekolah_id: 1, type: 'izin' };
    mockPermitService.findOne.mockResolvedValue(mockPermit);

    const result = await pipe.transform('1');
    expect(result).toEqual(mockPermit);
    expect(service.findOne).toHaveBeenCalledWith(1, 1);
  });

  it('should throw NotFoundException if ID is not a number', async () => {
    await expect(pipe.transform('abc')).rejects.toThrow(NotFoundException);
    await expect(pipe.transform('abc')).rejects.toThrow(
      'Format ID Permit tidak valid',
    );
  });

  it('should throw NotFoundException if permit is not found', async () => {
    mockPermitService.findOne.mockResolvedValue(null);

    await expect(pipe.transform('99')).rejects.toThrow(NotFoundException);
    await expect(pipe.transform('99')).rejects.toThrow(
      'Permit dengan ID 99 tidak ditemukan',
    );
  });
});
