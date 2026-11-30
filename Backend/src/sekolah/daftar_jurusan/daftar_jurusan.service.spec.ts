import { Test, TestingModule } from '@nestjs/testing';
import { DaftarJurusanService } from './daftar_jurusan.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CreateDaftarJurusanDto } from './dto/create-daftar-jurusan.dto';
import { DaftarJurusanEntity } from './entities/daftar-jurusan.entity';

describe('DaftarJurusanService', () => {
  let service: DaftarJurusanService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DaftarJurusanService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<DaftarJurusanService>(DaftarJurusanService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return list of streams and total', async () => {
      const mockStreams = [{ id: 1, name: 'IPA' }];
      prismaMock.stream.findMany.mockResolvedValue(mockStreams as any);
      prismaMock.stream.count.mockResolvedValue(1);

      const result = await service.findAll('uuid-123', 'IP', 1, 10);

      expect(result.data.list.length).toBe(1);
      expect(result.data.total).toBe(1);
      expect(prismaMock.stream.findMany).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.stream.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.findAll('uuid-123')).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('findOne', () => {
    it('should return a stream if found', async () => {
      const mockStream = { id: 1, name: 'IPA' };
      prismaMock.stream.findFirst.mockResolvedValue(mockStream as any);

      const result = await service.findOne(1, 1);
      expect(result.name).toBe('IPA');
    });

    it('should throw NotFoundException if not found', async () => {
      prismaMock.stream.findFirst.mockResolvedValue(null);
      await expect(service.findOne(99, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create a stream', async () => {
      const dto: CreateDaftarJurusanDto = { name: 'IPS' };
      prismaMock.stream.create.mockResolvedValue({ id: 2, ...dto } as any);

      const result = await service.create(1, dto);
      expect(result.name).toBe('IPS');
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.stream.create.mockRejectedValue(new Error('DB Error'));
      await expect(service.create(1, { name: 'IPA' })).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('update', () => {
    it('should update a stream', async () => {
      const mockEntity = { id: 1, name: 'IPA' } as DaftarJurusanEntity;
      prismaMock.stream.update.mockResolvedValue({ id: 1, name: 'IPA Baru' } as any);

      const result = await service.update(mockEntity, { name: 'IPA Baru' });
      expect(result.name).toBe('IPA Baru');
    });
  });

  describe('remove', () => {
    it('should remove a stream', async () => {
      const mockEntity = { id: 1, name: 'IPA' } as DaftarJurusanEntity;
      prismaMock.stream.delete.mockResolvedValue({ id: 1 } as any);

      await service.remove(mockEntity);
      expect(prismaMock.stream.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });

  describe('findAllForDropdown', () => {
    it('should return dropdown data', async () => {
      prismaMock.stream.findMany.mockResolvedValue([{ id: 1, name: 'IPA' }] as any);
      
      const result = await service.findAllForDropdown(1);
      expect(result.data.length).toBe(1);
    });
  });
});
