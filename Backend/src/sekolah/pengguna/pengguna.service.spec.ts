import { Test, TestingModule } from '@nestjs/testing';
import { PenggunaService } from './pengguna.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { InternalServerErrorException, NotFoundException, ConflictException } from '@nestjs/common';
import { CreatePenggunaDto } from './dto/create-pengguna.dto';
import { PenggunaEntity } from './entities/pengguna.entity';

describe('PenggunaService', () => {
  let service: PenggunaService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PenggunaService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<PenggunaService>(PenggunaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return list of users and total', async () => {
      const mockUsers = [{ id: 1, pegawai: { name: 'Pegawai 1' } }];
      prismaMock.userSekolah.findMany.mockResolvedValue(mockUsers as any);
      prismaMock.userSekolah.count.mockResolvedValue(1);

      const result = await service.findAll(1, 'Pegawai', 1, 10);

      expect(result.data.list.length).toBe(1);
      expect(result.data.total).toBe(1);
      expect(prismaMock.userSekolah.findMany).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.userSekolah.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.findAll(1)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('findOne', () => {
    it('should return a user if found', async () => {
      const mockUser = { id: 1, pegawai: { name: 'Pegawai 1' } };
      prismaMock.userSekolah.findFirst.mockResolvedValue(mockUser as any);

      const result = await service.findOne(1, 1);
      expect(result.id).toBe(1);
    });

    it('should throw NotFoundException if not found', async () => {
      prismaMock.userSekolah.findFirst.mockResolvedValue(null);
      await expect(service.findOne(99, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create a user', async () => {
      const dto: CreatePenggunaDto = { pegawai_id: 1, group_id: 1 };
      prismaMock.pegawai.findFirst.mockResolvedValue({ id: 1 } as any);
      prismaMock.groupSekolah.findFirst.mockResolvedValue({ id: 1 } as any);
      prismaMock.userSekolah.findFirst.mockResolvedValue(null); // Not existing
      prismaMock.userSekolah.create.mockResolvedValue({ id: 2, ...dto } as any);

      const result = await service.create(1, dto);
      expect(result.id).toBe(2);
    });

    it('should throw ConflictException if user exists', async () => {
      const dto: CreatePenggunaDto = { pegawai_id: 1, group_id: 1 };
      prismaMock.pegawai.findFirst.mockResolvedValue({ id: 1 } as any);
      prismaMock.groupSekolah.findFirst.mockResolvedValue({ id: 1 } as any);
      prismaMock.userSekolah.findFirst.mockResolvedValue({ id: 1 } as any); // Existing

      await expect(service.create(1, dto)).rejects.toThrow(ConflictException);
    });
  });

  describe('update', () => {
    it('should update a user', async () => {
      const mockEntity = { id: 1, sekolah_id: 1, pegawai_id: 1 } as PenggunaEntity;
      prismaMock.groupSekolah.findFirst.mockResolvedValue({ id: 2 } as any);
      prismaMock.userSekolah.findFirst.mockResolvedValue(null); // No conflict
      prismaMock.userSekolah.update.mockResolvedValue({ id: 1, group_id: 2 } as any);

      const result = await service.update(mockEntity, { group_id: 2 });
      expect(result.id).toBe(1);
    });

    it('should throw ConflictException if new pegawai_id already exists', async () => {
      const mockEntity = { id: 1, sekolah_id: 1, pegawai_id: 1 } as PenggunaEntity;
      prismaMock.pegawai.findFirst.mockResolvedValue({ id: 2 } as any);
      prismaMock.userSekolah.findFirst.mockResolvedValue({ id: 2 } as any); // Conflict with id 2

      await expect(service.update(mockEntity, { pegawai_id: 2 })).rejects.toThrow(ConflictException);
    });

    it('rejects a group owned by another school', async () => {
      const mockEntity = {
        id: 1,
        sekolah_id: 1,
        pegawai_id: 1,
      } as PenggunaEntity;
      prismaMock.groupSekolah.findFirst.mockResolvedValue(null);

      await expect(
        service.update(mockEntity, { group_id: 99 }),
      ).rejects.toThrow('Grup tidak ditemukan pada sekolah ini');
      expect(prismaMock.userSekolah.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should remove a user', async () => {
      const mockEntity = { id: 1 } as PenggunaEntity;
      prismaMock.userSekolah.delete.mockResolvedValue({ id: 1 } as any);

      await service.remove(mockEntity);
      expect(prismaMock.userSekolah.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });
});
