import { Test, TestingModule } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { FindSekolahPipe } from './pipes/sekolah-find.pipe';
import { PublicController } from './public.controller';
import { PublicService } from './public.service';

describe('PublicController', () => {
  let controller: PublicController;
  let service: PublicService;

  const mockPublicService = {
    getLandingDataByUuid: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PublicController],
      providers: [
        {
          provide: PublicService,
          useValue: mockPublicService,
        },
      ],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .overridePipe(FindSekolahPipe)
      .useValue({ transform: (v: any) => v }) // Mock the pipe to just return the value
      .compile();

    controller = module.get<PublicController>(PublicController);
    service = module.get<PublicService>(PublicService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getLandingData', () => {
    it('should return wrapped landing data', async () => {
      const mockData = { name: 'Test School' };

      // In reality, the pipe would have already fetched the data and passed it as 'sekolah'
      const result = await controller.getLandingData(mockData);

      expect(result).toEqual({ data: mockData });
    });
  });
});
