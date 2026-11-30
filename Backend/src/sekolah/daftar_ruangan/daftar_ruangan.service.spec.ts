import { Test, TestingModule } from '@nestjs/testing';
import { DaftarRuanganService } from './daftar_ruangan.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CreateDaftarRuanganDto } from './dto/create-daftar-ruangan.dto';
import { DaftarRuanganEntity } from './entities/daftar-ruangan.entity';

describe('DaftarRuanganService', () => {
  let service: DaftarRuanganService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DaftarRuanganService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<DaftarRuanganService>(DaftarRuanganService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return list of rooms and total', async () => {
      const mockRooms = [{ id: 1, name: 'Lab Komputer' }];
      prismaMock.room.findMany.mockResolvedValue(mockRooms as any);
      prismaMock.room.count.mockResolvedValue(1);

      const result = await service.findAll(1, 'Lab', 1, 10);

      expect(result.data.list.length).toBe(1);
      expect(result.data.total).toBe(1);
      expect(prismaMock.room.findMany).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.room.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.findAll(1)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('findOne', () => {
    it('should return a room if found', async () => {
      const mockRoom = { id: 1, name: 'Lab Komputer' };
      prismaMock.room.findFirst.mockResolvedValue(mockRoom as any);

      const result = await service.findOne(1, 1);
      expect(result.name).toBe('Lab Komputer');
    });

    it('should throw NotFoundException if not found', async () => {
      prismaMock.room.findFirst.mockResolvedValue(null);
      await expect(service.findOne(99, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create a room', async () => {
      const dto: CreateDaftarRuanganDto = { name: 'Lab Biologi' };
      prismaMock.room.create.mockResolvedValue({ id: 2, ...dto } as any);

      const result = await service.create(1, dto);
      expect(result.name).toBe('Lab Biologi');
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.room.create.mockRejectedValue(new Error('DB Error'));
      await expect(service.create(1, { name: 'Lab Komputer' })).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('update', () => {
    it('should update a room', async () => {
      const mockEntity = { id: 1, name: 'Lab' } as DaftarRuanganEntity;
      prismaMock.room.update.mockResolvedValue({ id: 1, name: 'Lab Komputer Baru' } as any);

      const result = await service.update(mockEntity, { name: 'Lab Komputer Baru' });
      expect(result.name).toBe('Lab Komputer Baru');
    });
  });

  describe('remove', () => {
    it('should remove a room', async () => {
      const mockEntity = { id: 1, name: 'Lab Komputer' } as DaftarRuanganEntity;
      prismaMock.room.delete.mockResolvedValue({ id: 1 } as any);

      await service.remove(mockEntity);
      expect(prismaMock.room.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });

  describe('getOptions', () => {
    it('should return room options', async () => {
      prismaMock.room.findMany.mockResolvedValue([{ id: 1, name: 'Lab Komputer' }] as any);
      
      const result = await service.getOptions(1);
      expect(result.length).toBe(1);
    });
  });
});
