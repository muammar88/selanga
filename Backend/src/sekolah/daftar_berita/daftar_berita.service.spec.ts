import { Test, TestingModule } from '@nestjs/testing';
import { DaftarBeritaService } from './daftar_berita.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { NotFoundException, InternalServerErrorException } from '@nestjs/common';
import * as fs from 'fs';

jest.mock('fs');

describe('DaftarBeritaService', () => {
  let service: DaftarBeritaService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DaftarBeritaService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<DaftarBeritaService>(DaftarBeritaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return a list of berita and total count', async () => {
      const mockBerita = [{ id: 1, title: 'Test Berita', thumbnail: 'thumb.jpg', berita_tags: [] }];
      prismaMock.berita.findMany.mockResolvedValue(mockBerita as any);
      prismaMock.berita.count.mockResolvedValue(1);

      const result = await service.findAll('uuid-123');

      expect(result.data.list[0].title).toBe('Test Berita');
      expect(result.data.list[0].thumbnail_url).toBe('/public/sekolah/tumbnail/thumb.jpg');
      expect(result.data.total).toBe(1);
    });

    it('should throw InternalServerErrorException on database error', async () => {
      prismaMock.berita.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.findAll('uuid-123')).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('findOne', () => {
    it('should return a single berita', async () => {
      const mockBerita = { id: 1, title: 'Test Berita', thumbnail: null, berita_tags: [] };
      prismaMock.berita.findUnique.mockResolvedValue(mockBerita as any);

      const result = await service.findOne(1);
      expect(result.title).toBe('Test Berita');
    });

    it('should throw NotFoundException if berita not found', async () => {
      prismaMock.berita.findUnique.mockResolvedValue(null);
      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should delete berita and its thumbnail', async () => {
      const mockBerita = { id: 1, thumbnail: 'thumb.jpg' };
      prismaMock.berita.findUnique.mockResolvedValue(mockBerita as any);
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      prismaMock.$transaction.mockImplementation(async (fn) => fn(prismaMock));

      await service.remove(1);

      expect(fs.unlinkSync).toHaveBeenCalled();
      expect(prismaMock.berita.delete).toHaveBeenCalled();
    });

    it('should throw NotFoundException if trying to remove non-existent berita', async () => {
      prismaMock.berita.findUnique.mockResolvedValue(null);
      await expect(service.remove(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getTags', () => {
    it('should return tags for a sekolah', async () => {
      const mockTags = [{ id: 1, name: 'Tag 1' }];
      prismaMock.tag.findMany.mockResolvedValue(mockTags as any);

      const result = await service.getTags('uuid-123');
      expect(result).toEqual(mockTags);
    });
  });
});
