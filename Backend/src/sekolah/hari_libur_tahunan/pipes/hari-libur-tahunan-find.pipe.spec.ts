import { NotFoundException } from '@nestjs/common';
import { HariLiburTahunanService } from '../hari-libur-tahunan.service';
import { FindHariLiburTahunanPipe } from './hari-libur-tahunan-find.pipe';

const mockHariLiburTahunanService = {
  findOne: jest.fn(),
};

describe('FindHariLiburTahunanPipe', () => {
  let pipe: FindHariLiburTahunanPipe;
  let requestObj: any;

  beforeEach(() => {
    requestObj = { user: { id: 1 } };
    pipe = new FindHariLiburTahunanPipe(
      requestObj,
      mockHariLiburTahunanService as any as HariLiburTahunanService,
    );
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(pipe).toBeDefined();
  });

  it('should throw NotFoundException if id is NaN', async () => {
    await expect(pipe.transform('invalid')).rejects.toThrow(
      new NotFoundException('Format ID hari libur tidak valid'),
    );
  });

  it('should return record if found', async () => {
    const mockRecord = { id: 2, day: 1, month: 1, desc: 'Test' };
    mockHariLiburTahunanService.findOne.mockResolvedValue(mockRecord);

    const result = await pipe.transform('2');
    expect(result).toEqual(mockRecord);
    expect(mockHariLiburTahunanService.findOne).toHaveBeenCalledWith(2, 1);
  });

  it('should throw NotFoundException if service returns null/undefined', async () => {
    mockHariLiburTahunanService.findOne.mockResolvedValue(null);

    await expect(pipe.transform('99')).rejects.toThrow(
      new NotFoundException('Hari libur tidak ditemukan'),
    );
    expect(mockHariLiburTahunanService.findOne).toHaveBeenCalledWith(99, 1);
  });
});
