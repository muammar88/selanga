import { Test, TestingModule } from '@nestjs/testing';
import { FindSekolahPipe } from './pipes/sekolah-find.pipe';
import { PublicLandingController } from './public-landing.controller';
import { PublicLandingService } from './public-landing.service';

describe('PublicLandingController', () => {
  let controller: PublicLandingController;
  let service: PublicLandingService;

  const mockPublicLandingService = {
    getLandingDataByUuid: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PublicLandingController],
      providers: [
        {
          provide: PublicLandingService,
          useValue: mockPublicLandingService,
        },
      ],
    })
      .overridePipe(FindSekolahPipe)
      .useValue({ transform: (v: any) => v }) // Mock the pipe to just return the value
      .compile();

    controller = module.get<PublicLandingController>(PublicLandingController);
    service = module.get<PublicLandingService>(PublicLandingService);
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
