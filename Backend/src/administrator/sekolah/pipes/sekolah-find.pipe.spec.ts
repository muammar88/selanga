import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { SekolahService } from '../sekolah.service';
import { FindSekolahPipe } from './sekolah-find.pipe';

describe('FindSekolahPipe', () => {
  let pipe: FindSekolahPipe;
  let service: SekolahService;

  const mockSekolahService = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FindSekolahPipe,
        {
          provide: SekolahService,
          useValue: mockSekolahService,
        },
      ],
    }).compile();

    pipe = module.get<FindSekolahPipe>(FindSekolahPipe);
    service = module.get<SekolahService>(SekolahService);
  });

  it('should be defined', () => {
    expect(pipe).toBeDefined();
  });

  it('should return a school if found', async () => {
    const mockSekolah = { id: 1, name: 'SD Test' };
    mockSekolahService.findOne.mockResolvedValue(mockSekolah);

    const result = await pipe.transform('1');
    expect(result).toEqual(mockSekolah);
    expect(service.findOne).toHaveBeenCalledWith(1);
  });

  it('should throw NotFoundException if ID is not a number', async () => {
    await expect(pipe.transform('abc')).rejects.toThrow(NotFoundException);
    await expect(pipe.transform('abc')).rejects.toThrow(
      'Format ID Sekolah tidak valid',
    );
  });

  it('should throw NotFoundException if school is not found', async () => {
    mockSekolahService.findOne.mockResolvedValue(null);

    await expect(pipe.transform('99')).rejects.toThrow(NotFoundException);
    await expect(pipe.transform('99')).rejects.toThrow(
      'Sekolah dengan ID 99 tidak ditemukan',
    );
  });
});
