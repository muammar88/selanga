import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PublicLandingService } from '../public-landing.service';
import { FindSekolahPipe } from './sekolah-find.pipe';

describe('FindSekolahPipe', () => {
  let pipe: FindSekolahPipe;
  let service: PublicLandingService;

  const mockPublicLandingService = {
    getLandingDataByUuid: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FindSekolahPipe,
        {
          provide: PublicLandingService,
          useValue: mockPublicLandingService,
        },
      ],
    }).compile();

    pipe = module.get<FindSekolahPipe>(FindSekolahPipe);
    service = module.get<PublicLandingService>(PublicLandingService);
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
      mockPublicLandingService.getLandingDataByUuid.mockResolvedValue(null);

      await expect(pipe.transform(uuid)).rejects.toThrow(
        new NotFoundException(`Sekolah dengan UUID ${uuid} tidak ditemukan`),
      );
    });

    it('should return sekolah data if found', async () => {
      const mockData = { name: 'Test School' };
      mockPublicLandingService.getLandingDataByUuid.mockResolvedValue(mockData);

      const result = await pipe.transform(uuid);

      expect(result).toEqual(mockData);
      expect(service.getLandingDataByUuid).toHaveBeenCalledWith(uuid);
    });
  });
});
