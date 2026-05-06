import { Test, TestingModule } from '@nestjs/testing';
import { PpdbController } from './ppdb.controller';
import { PpdbService } from './ppdb.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/prisma/prisma.mock';
import { REQUEST } from '@nestjs/core';

describe('PpdbController', () => {
  let controller: PpdbController;

  const mockPpdbService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    activate: jest.fn(),
  };

  const mockRequest = { params: { uuid: 'uuid-123', id: '1' } };

  beforeEach(async () => {
    const prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PpdbController],
      providers: [
        { provide: PpdbService, useValue: mockPpdbService },
        { provide: PrismaService, useValue: prismaMock },
        { provide: REQUEST, useValue: mockRequest },
      ],
    }).compile();

    controller = await module.resolve<PpdbController>(PpdbController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
