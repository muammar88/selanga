import { Test, TestingModule } from '@nestjs/testing';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { PrismaService } from 'src/prisma/prisma.service';
import { DaftarBeritaService } from './daftar_berita.service';

jest.mock('fs');

describe('DaftarBeritaService (Admin)', () => {
  let service: DaftarBeritaService;
  let prismaMock: MockPrismaService;

  const mockSekolah = { id: 1, uuid: 'sekolah-uuid' };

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
    it('should return a list of berita with thumbnail_url', async () => {
      const mockBerita = [
        {
          id: 1,
          title: 'Berita 1',
          thumbnail: 'thumb1.jpg',
          sekolah_id: 1,
          berita_tags: [],
        },
      ];
      prismaMock.berita.findMany.mockResolvedValue(mockBerita as any);
      prismaMock.berita.count.mockResolvedValue(1);

      const result = await service.findAll('sekolah-uuid');

      expect(result.data.list[0].thumbnail_url).toBe(
        '/public/sekolah/1/berita/thumb1.jpg',
      );
      expect(result.data.total).toBe(1);
    });
  });

  describe('create', () => {
    const createDto = {
      title: 'Judul Baru',
      content: 'Konten',
      status: 'PUBLISHED' as any,
      is_unggulan: true,
      tags: [1, 'tag-baru'] as any,
    };

    it('should set published_at if status is PUBLISHED and no date provided', async () => {
      prismaMock.sekolah.findUnique.mockResolvedValue(mockSekolah as any);
      prismaMock.berita.findMany.mockResolvedValue([]); // No existing unggulan
      prismaMock.$transaction.mockImplementation(async (fn) => fn(prismaMock));
      prismaMock.berita.create.mockResolvedValue({
        id: 10,
        ...createDto,
        sekolah_id: 1,
      } as any);
      prismaMock.tag.upsert.mockResolvedValue({
        id: 100,
        name: 'tag-baru',
      } as any);
      prismaMock.tag.findFirst.mockResolvedValue({ id: 1 } as any);
      prismaMock.beritaTag.create.mockResolvedValue({} as any);

      const result = await service.create('sekolah-uuid', createDto);

      expect(prismaMock.berita.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            published_at: expect.any(Date),
            status: 'PUBLISHED',
          }),
        }),
      );
    });

    it('should rollover is_unggulan if already 3 featured news exist', async () => {
      prismaMock.sekolah.findUnique.mockResolvedValue(mockSekolah as any);
      const existingUnggulan = [
        { id: 1, is_unggulan: true, created_at: new Date('2024-01-01') },
        { id: 2, is_unggulan: true, created_at: new Date('2024-01-02') },
        { id: 3, is_unggulan: true, created_at: new Date('2024-01-03') },
      ];
      prismaMock.berita.findMany.mockResolvedValue(existingUnggulan as any);
      prismaMock.$transaction.mockImplementation(async (fn) => fn(prismaMock));
      prismaMock.berita.create.mockResolvedValue({
        id: 4,
        ...createDto,
      } as any);
      prismaMock.berita.update.mockResolvedValue({} as any);
      prismaMock.tag.findFirst.mockResolvedValue({ id: 1 } as any);
      prismaMock.tag.upsert.mockResolvedValue({ id: 100 } as any);
      prismaMock.beritaTag.create.mockResolvedValue({} as any);

      await service.create('sekolah-uuid', createDto);

      // Should update the oldest (id: 1) to false
      expect(prismaMock.berita.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { is_unggulan: false },
      });
    });
  });

  describe('update', () => {
    const updateDto = {
      is_unggulan: true,
      status: 'PUBLISHED' as any,
    };

    it('should set published_at when status changes to PUBLISHED for the first time', async () => {
      const existing = {
        id: 1,
        status: 'DRAFT',
        published_at: null,
        sekolah_id: 1,
        is_unggulan: false,
      };
      prismaMock.berita.findFirst.mockResolvedValue(existing as any);
      prismaMock.berita.findMany.mockResolvedValue([]);
      prismaMock.$transaction.mockImplementation(async (fn) => fn(prismaMock));
      prismaMock.berita.update.mockResolvedValue({
        ...existing,
        ...updateDto,
      } as any);

      await service.update(1, 1, updateDto);

      expect(prismaMock.berita.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            published_at: expect.any(Date),
          }),
        }),
      );
    });

    it('should rollover is_unggulan if updated to true and already 3 exist', async () => {
      const existing = { id: 10, is_unggulan: false, sekolah_id: 1 };
      prismaMock.berita.findFirst.mockResolvedValue(existing as any);
      const existingUnggulan = [
        { id: 1, is_unggulan: true },
        { id: 2, is_unggulan: true },
        { id: 3, is_unggulan: true },
      ];
      prismaMock.berita.findMany.mockResolvedValue(existingUnggulan as any);
      prismaMock.$transaction.mockImplementation(async (fn) => fn(prismaMock));
      prismaMock.berita.update.mockResolvedValue({
        ...existing,
        is_unggulan: true,
      } as any);

      await service.update(10, 1, { is_unggulan: true });

      expect(prismaMock.berita.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { is_unggulan: false },
      });
    });
  });

  describe('remove', () => {
    it('should delete related berita tags before deleting berita', async () => {
      const existing = { id: 1, thumbnail: null, sekolah_id: 1 };
      prismaMock.berita.findFirst.mockResolvedValue(existing as any);
      prismaMock.$transaction.mockImplementation(async (fn) => fn(prismaMock));

      await service.remove(1, 1);

      expect(prismaMock.beritaTag.deleteMany).toHaveBeenCalledWith({
        where: { berita_id: 1 },
      });
      expect(prismaMock.berita.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('should not update or remove another school berita', async () => {
      prismaMock.berita.findFirst.mockResolvedValue(null);

      await expect(service.update(99, 2, { title: 'Cross-tenant' })).rejects.toThrow(
        'Berita tidak ditemukan',
      );
      await expect(service.remove(99, 2)).rejects.toThrow(
        'Berita tidak ditemukan',
      );
      expect(prismaMock.berita.update).not.toHaveBeenCalled();
      expect(prismaMock.berita.delete).not.toHaveBeenCalled();
    });
  });
});
