import { Test, TestingModule } from '@nestjs/testing';
import { AdministratorService } from './administrator.service';
import { AdminNavigationService } from './common/admin-navigation.service';

describe('AdministratorService', () => {
  let service: AdministratorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdministratorService,
        {
          provide: AdminNavigationService,
          useValue: { forAdmin: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<AdministratorService>(AdministratorService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
