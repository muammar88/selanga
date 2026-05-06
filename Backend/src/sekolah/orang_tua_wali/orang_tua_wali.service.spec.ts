import { Test, TestingModule } from '@nestjs/testing';
import { OrangTuaWaliService } from './orang_tua_wali.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { SekolahService } from '../sekolah.service';
import { InternalServerErrorException, NotFoundException } from '@nestjs/common';

describe('OrangTuaWaliService', () => {
  let service: OrangTuaWaliService;
  let prismaMock: MockPrismaService;
  let sekolahServiceMock: Partial<SekolahService>;

  beforeEach(async () => {
    prismaMock = createPrismaMock();
    sekolahServiceMock = {
      getSekolahId: jest.fn().mockResolvedValue(1),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrangTuaWaliService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: SekolahService, useValue: sekolahServiceMock },
      ],
    }).compile();

    service = module.get<OrangTuaWaliService>(OrangTuaWaliService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return list of parents and total', async () => {
      prismaMock.parent.findMany.mockResolvedValue([{ id: 1, name: 'Orang Tua A' }] as any);
      prismaMock.parent.count.mockResolvedValue(1);

      const result = await service.findAll('uuid-123', '', 1, 10);
      expect(result.data.total).toBe(1);
      expect(prismaMock.parent.findMany).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.parent.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.findAll('uuid-123')).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('findOne', () => {
    it('should return parent if found', async () => {
      prismaMock.parent.findFirst.mockResolvedValue({ id: 1 } as any);
      const result = await service.findOne('uuid-123', 1);
      expect(result.data).toBeDefined();
    });

    it('should throw NotFoundException if not found', async () => {
      prismaMock.parent.findFirst.mockResolvedValue(null);
      await expect(service.findOne('uuid-123', 99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create a parent', async () => {
      prismaMock.parent.create.mockResolvedValue({ id: 1, name: 'Orang Tua A' } as any);
      const result = await service.create('uuid-123', { name: 'Orang Tua A' });
      expect(result.data.id).toBe(1);
    });
  });

  describe('update', () => {
    it('should update a parent', async () => {
      prismaMock.parent.findFirst.mockResolvedValue({ id: 1 } as any);
      prismaMock.parent.update.mockResolvedValue({ id: 1, name: 'Updated' } as any);
      const result = await service.update('uuid-123', 1, { name: 'Updated' });
      expect(result.data.name).toBe('Updated');
    });

    it('should throw NotFoundException if parent not found', async () => {
      prismaMock.parent.findFirst.mockResolvedValue(null);
      await expect(service.update('uuid-123', 99, {})).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should remove a parent', async () => {
      prismaMock.parent.findFirst.mockResolvedValue({ id: 1 } as any);
      prismaMock.parent.delete.mockResolvedValue({ id: 1 } as any);
      const result = await service.remove('uuid-123', 1);
      expect(result.message).toBeDefined();
    });

    it('should throw NotFoundException if not found', async () => {
      prismaMock.parent.findFirst.mockResolvedValue(null);
      await expect(service.remove('uuid-123', 99)).rejects.toThrow(NotFoundException);
    });
  });
});
