import { Test, TestingModule } from '@nestjs/testing';
import { AdministratorService } from './administrator.service';
import { PrismaService } from 'src/prisma/prisma.service';

describe('AdministratorService', () => {
  let service: AdministratorService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdministratorService,
        {
          provide: PrismaService,
          useValue: {
            tabAdmin: { findMany: jest.fn() },
            menuAdmin: { findMany: jest.fn() },
          },
        },
      ],
    }).compile();

    service = module.get<AdministratorService>(AdministratorService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
