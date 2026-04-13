import { NotFoundException } from '@nestjs/common';
import { HariLiburService } from '../hari-libur.service';
import { FindHariLiburPipe } from './hari-libur-find.pipe';

const mockHariLiburService = {
  findOne: jest.fn(),
};

describe('FindHariLiburPipe', () => {
  let pipe: FindHariLiburPipe;
  let requestObj: any;

  beforeEach(() => {
    requestObj = { user: { id: 1 } };
    pipe = new FindHariLiburPipe(
      requestObj,
      mockHariLiburService as any as HariLiburService,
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
    const mockRecord = { id: 2, holiday: new Date(), desc: 'Test' };
    mockHariLiburService.findOne.mockResolvedValue(mockRecord);

    const result = await pipe.transform('2');
    expect(result).toEqual(mockRecord);
    expect(mockHariLiburService.findOne).toHaveBeenCalledWith(2, 1);
  });

  it('should throw NotFoundException if service returns null/undefined', async () => {
    mockHariLiburService.findOne.mockResolvedValue(null);

    await expect(pipe.transform('99')).rejects.toThrow(
      new NotFoundException('Hari libur tidak ditemukan'),
    );
    expect(mockHariLiburService.findOne).toHaveBeenCalledWith(99, 1);
  });
});
