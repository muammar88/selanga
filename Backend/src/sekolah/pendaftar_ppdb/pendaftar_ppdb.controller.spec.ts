import { Test, TestingModule } from '@nestjs/testing';
import { PendaftarPpdbController } from './pendaftar_ppdb.controller';
import { PendaftarPpdbService } from './pendaftar_ppdb.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock } from 'src/prisma/prisma.mock';
import { REQUEST } from '@nestjs/core';

describe('PendaftarPpdbController', () => {
  let controller: PendaftarPpdbController;

  const mockPendaftarPpdbService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    pass: jest.fn(),
  };

  const mockRequest = { params: { uuid: 'uuid-123', id: '1' } };

  beforeEach(async () => {
    const prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PendaftarPpdbController],
      providers: [
        { provide: PendaftarPpdbService, useValue: mockPendaftarPpdbService },
        { provide: PrismaService, useValue: prismaMock },
        { provide: REQUEST, useValue: mockRequest },
      ],
    }).compile();

    controller = await module.resolve<PendaftarPpdbController>(PendaftarPpdbController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
