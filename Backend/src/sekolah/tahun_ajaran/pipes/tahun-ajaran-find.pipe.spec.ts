import { NotFoundException } from '@nestjs/common';
import { TahunAjaranService } from '../tahun-ajaran.service';
import { FindTahunAjaranPipe } from './tahun-ajaran-find.pipe';

const mockTahunAjaranService = {
  findOne: jest.fn(),
};

describe('FindTahunAjaranPipe', () => {
  let pipe: FindTahunAjaranPipe;
  let requestObj: any;

  beforeEach(() => {
    requestObj = { user: { id: 999, sekolah_id: 1 } };
    pipe = new FindTahunAjaranPipe(
      requestObj,
      mockTahunAjaranService as any as TahunAjaranService,
    );
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(pipe).toBeDefined();
  });

  it('should throw NotFoundException if id is NaN', async () => {
    await expect(pipe.transform('invalid')).rejects.toThrow(
      new NotFoundException('Format ID tahun ajaran tidak valid'),
    );
  });

  it('should return record if found', async () => {
    const mockRecord = {
      id: 2,
      name: 'Tahun Ajaran',
      start_date: new Date(),
      end_date: new Date(),
    };
    mockTahunAjaranService.findOne.mockResolvedValue(mockRecord);

    const result = await pipe.transform('2');
    expect(result).toEqual(mockRecord);
    expect(mockTahunAjaranService.findOne).toHaveBeenCalledWith(2, 1);
  });

  it('should throw NotFoundException if service throws or returns null', async () => {
    mockTahunAjaranService.findOne.mockResolvedValue(null);

    await expect(pipe.transform('99')).rejects.toThrow(
      new NotFoundException('Tahun ajaran tidak ditemukan'),
    );
    expect(mockTahunAjaranService.findOne).toHaveBeenCalledWith(99, 1);
  });
});
