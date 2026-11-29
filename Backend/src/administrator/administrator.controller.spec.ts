import { Test, TestingModule } from '@nestjs/testing';
import { AdministratorController } from './administrator.controller';
import { AdministratorService } from './administrator.service';
import { JwtAdminAuthGuard } from './common/guards/jwt-auth.guard';

describe('AdministratorController', () => {
  let controller: AdministratorController;
  let service: AdministratorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdministratorController],
      providers: [
        {
          provide: AdministratorService,
          useValue: {
            index: jest.fn(),
          },
        },
      ],
    })
      .overrideGuard(JwtAdminAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AdministratorController>(AdministratorController);
    service = module.get<AdministratorService>(AdministratorService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
