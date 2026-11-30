import { Test, TestingModule } from '@nestjs/testing';
import { DaftarKelasService } from './daftar_kelas.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CreateDaftarKelasDto } from './dto/create-daftar-kelas.dto';
import { DaftarKelasEntity } from './entities/daftar-kelas.entity';

describe('DaftarKelasService', () => {
  let service: DaftarKelasService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DaftarKelasService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<DaftarKelasService>(DaftarKelasService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return list of classes and total', async () => {
      const mockItems = [{ id: 1, name: '10A', stream: { name: 'IPA' } }];
      prismaMock.kelas.findMany.mockResolvedValue(mockItems as any);
      prismaMock.kelas.count.mockResolvedValue(1);

      const result = await service.findAll('uuid-123', '10', 1, 10);

      expect(result.data.list.length).toBe(1);
      expect(result.data.total).toBe(1);
      expect(prismaMock.kelas.findMany).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.kelas.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.findAll('uuid-123')).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('findOne', () => {
    it('should return a class if found', async () => {
      const mockItem = { id: 1, name: '10A' };
      prismaMock.kelas.findFirst.mockResolvedValue(mockItem as any);

      const result = await service.findOne(1, 1);
      expect(result.name).toBe('10A');
    });

    it('should throw NotFoundException if not found', async () => {
      prismaMock.kelas.findFirst.mockResolvedValue(null);
      await expect(service.findOne(99, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create a class', async () => {
      const dto: CreateDaftarKelasDto = { stream_id: 1, level: 10, name: '10A' };
      prismaMock.stream.findFirst.mockResolvedValue({ id: 1 } as any);
      prismaMock.kelas.create.mockResolvedValue({ id: 2, ...dto } as any);

      const result = await service.create(1, dto);
      expect(result.name).toBe('10A');
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.stream.findFirst.mockResolvedValue({ id: 1 } as any);
      prismaMock.kelas.create.mockRejectedValue(new Error('DB Error'));
      await expect(service.create(1, { stream_id: 1, level: 10, name: '10A' })).rejects.toThrow(InternalServerErrorException);
    });

    it('rejects a stream owned by another school', async () => {
      prismaMock.stream.findFirst.mockResolvedValue(null);

      await expect(
        service.create(1, { stream_id: 99, level: 10, name: '10A' }),
      ).rejects.toThrow('Jurusan tidak ditemukan pada sekolah ini');
      expect(prismaMock.kelas.create).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should update a class', async () => {
      const mockEntity = { id: 1, name: '10A' } as DaftarKelasEntity;
      prismaMock.kelas.update.mockResolvedValue({ id: 1, name: '10B' } as any);

      const result = await service.update(mockEntity, { name: '10B' });
      expect(result.name).toBe('10B');
    });
  });

  describe('remove', () => {
    it('should remove a class', async () => {
      const mockEntity = { id: 1, name: '10A' } as DaftarKelasEntity;
      prismaMock.kelas.delete.mockResolvedValue({ id: 1 } as any);

      await service.remove(mockEntity);
      expect(prismaMock.kelas.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });

  describe('getOptions', () => {
    it('returns id, name, and level without changing the options envelope', async () => {
      const options = [
        { id: 1, name: '10A', level: 10 },
        { id: 2, name: '11A', level: 11 },
      ];
      prismaMock.kelas.findMany.mockResolvedValue(options as any);

      const result = await service.getOptions('uuid-123');

      expect(result).toEqual(options);
      expect(prismaMock.kelas.findMany).toHaveBeenCalledWith({
        where: { sekolah: { uuid: 'uuid-123' } },
        select: { id: true, name: true, level: true },
        orderBy: [{ name: 'asc' }],
      });
    });
  });
});
