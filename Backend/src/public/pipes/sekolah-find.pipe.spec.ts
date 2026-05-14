import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PublicService } from '../public.service';
import { FindSekolahPipe } from './sekolah-find.pipe';

describe('FindSekolahPipe', () => {
  let pipe: FindSekolahPipe;
  let service: PublicService;

  const mockPublicService = {
    getLandingDataByUuid: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FindSekolahPipe,
        {
          provide: PublicService,
          useValue: mockPublicService,
        },
      ],
    }).compile();

    pipe = module.get<FindSekolahPipe>(FindSekolahPipe);
    service = module.get<PublicService>(PublicService);
  });

  it('should be defined', () => {
    expect(pipe).toBeDefined();
  });

  describe('transform', () => {
    const uuid = 'test-uuid';

    it('should throw NotFoundException if uuid is empty', async () => {
      await expect(pipe.transform('')).rejects.toThrow(
        new NotFoundException('UUID Sekolah tidak valid'),
      );
    });

    it('should throw NotFoundException if service returns null', async () => {
      mockPublicService.getLandingDataByUuid.mockResolvedValue(null);

      await expect(pipe.transform(uuid)).rejects.toThrow(
        new NotFoundException(`Sekolah dengan UUID ${uuid} tidak ditemukan`),
      );
    });

    it('should return sekolah data if found', async () => {
      const mockData = { name: 'Test School' };
      mockPublicService.getLandingDataByUuid.mockResolvedValue(mockData);

      const result = await pipe.transform(uuid);

      expect(result).toEqual(mockData);
      expect(service.getLandingDataByUuid).toHaveBeenCalledWith(uuid);
    });
  });
});
