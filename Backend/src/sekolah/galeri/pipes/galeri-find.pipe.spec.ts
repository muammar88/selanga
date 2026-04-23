import { Test, TestingModule } from '@nestjs/testing';
import { GaleriEntity } from '../entities/galeri.entity';
import { GaleriService } from '../galeri.service';
import { FindGaleriPipe } from './galeri-find.pipe';

describe('FindGaleriPipe', () => {
  let pipe: FindGaleriPipe;
  let service: GaleriService;

  const mockGaleriService = {
    findOne: jest.fn(),
  };

  const mockRequest = {
    user: {
      sekolah_id: 1,
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FindGaleriPipe,
        {
          provide: GaleriService,
          useValue: mockGaleriService,
        },
        {
          provide: 'REQUEST',
          useValue: mockRequest,
        },
      ],
    }).compile();

    pipe = await module.resolve<FindGaleriPipe>(FindGaleriPipe);
    service = module.get<GaleriService>(GaleriService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(pipe).toBeDefined();
  });

  it('should transform an id into a GaleriEntity', async () => {
    const mockEntity = { id: 1, title: 'Test Galeri' } as GaleriEntity;
    mockGaleriService.findOne.mockResolvedValue(mockEntity);

    const result = await pipe.transform('1');
    expect(result).toEqual(mockEntity);
    expect(service.findOne).toHaveBeenCalledWith(1, 1);
  });
});
