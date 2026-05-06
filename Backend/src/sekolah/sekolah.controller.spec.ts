import { Test, TestingModule } from '@nestjs/testing';
import { SekolahController } from './sekolah.controller';
import { SekolahService } from './sekolah.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/prisma/prisma.mock';

describe('SekolahController', () => {
  let controller: SekolahController;

  const mockSekolahService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    findOneByUUID: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    getSekolahId: jest.fn(),
    index: jest.fn(),
  };

  beforeEach(async () => {
    const prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [SekolahController],
      providers: [
        { provide: SekolahService, useValue: mockSekolahService },
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    controller = await module.resolve<SekolahController>(SekolahController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
