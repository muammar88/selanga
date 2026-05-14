import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { BeritaService } from './berita.service';

describe('BeritaService (Public)', () => {
  let service: BeritaService;
  let prisma: PrismaService;

  const mockSekolah = { id: 1, uuid: 'sekolah-uuid', name: 'SMA 9 Abdya' };

  const mockBerita = [
    {
      id: 1,
      title: 'Berita 1',
      slug: 'berita-1',
      sekolah_id: 1,
      status: 'PUBLISHED',
      published_at: new Date('2024-05-10'),
      views: 100,
      is_unggulan: true,
      thumbnail: 'thumb1.jpg',
      berita_tags: [],
    },
    {
      id: 2,
      title: 'Berita 2',
      slug: 'berita-2',
      sekolah_id: 1,
      status: 'PUBLISHED',
      published_at: new Date('2024-05-11'),
      views: 200,
      is_unggulan: true,
      thumbnail: 'thumb2.jpg',
      berita_tags: [],
    },
    {
      id: 3,
      title: 'Berita 3',
      slug: 'berita-3',
      sekolah_id: 1,
      status: 'PUBLISHED',
      published_at: new Date('2024-05-12'),
      views: 300,
      is_unggulan: true,
      thumbnail: 'thumb3.jpg',
      berita_tags: [],
    },
    {
      id: 4,
      title: 'Berita 4',
      slug: 'berita-4',
      sekolah_id: 1,
      status: 'PUBLISHED',
      published_at: new Date('2024-05-09'),
      views: 50,
      is_unggulan: false,
      thumbnail: null,
      berita_tags: [],
    },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BeritaService,
        {
          provide: PrismaService,
          useValue: {
            sekolah: {
              findUnique: jest.fn(),
            },
            berita: {
              findMany: jest.fn(),
              count: jest.fn(),
              updateMany: jest.fn(),
              findFirst: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<BeritaService>(BeritaService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findList', () => {
    it('should throw NotFoundException if sekolah not found', async () => {
      jest.spyOn(prisma.sekolah, 'findUnique').mockResolvedValue(null);
      await expect(service.findList('invalid-uuid')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return berita list, unggulan, and populer', async () => {
      jest
        .spyOn(prisma.sekolah, 'findUnique')
        .mockResolvedValue(mockSekolah as any);

      // Order: 1. fetchUnggulan, 2. berita list, 3. populer
      jest
        .spyOn(prisma.berita, 'findMany')
        .mockResolvedValueOnce(mockBerita.filter((b) => b.is_unggulan) as any); // for unggulan
      jest
        .spyOn(prisma.berita, 'findMany')
        .mockResolvedValueOnce([...mockBerita] as any); // for berita list
      jest.spyOn(prisma.berita, 'count').mockResolvedValue(mockBerita.length);
      jest
        .spyOn(prisma.berita, 'findMany')
        .mockResolvedValueOnce(
          [...mockBerita].sort((a, b) => b.views - a.views) as any,
        ); // for populer

      const result = await service.findList('sekolah-uuid');

      expect(result.data.list).toHaveLength(mockBerita.length);
      expect(result.data.total).toBe(mockBerita.length);
      expect(result.data.unggulan).toHaveLength(3);
      expect(result.data.populer).toBeDefined();
      expect(result.data.list[0].thumbnail_url).toContain(
        '/public/sekolah/1/berita/thumb1.jpg',
      );
    });

    it('should not fetch unggulan if page > 1', async () => {
      jest
        .spyOn(prisma.sekolah, 'findUnique')
        .mockResolvedValue(mockSekolah as any);
      jest
        .spyOn(prisma.berita, 'findMany')
        .mockResolvedValueOnce(mockBerita as any); // list
      jest.spyOn(prisma.berita, 'count').mockResolvedValue(mockBerita.length);
      jest.spyOn(prisma.berita, 'findMany').mockResolvedValueOnce([]); // populer

      const result = await service.findList(
        'sekolah-uuid',
        undefined,
        undefined,
        undefined,
        2,
      );

      expect(result.data.unggulan).toHaveLength(0);
    });

    it('should sort by views if sort is terpopuler', async () => {
      jest
        .spyOn(prisma.sekolah, 'findUnique')
        .mockResolvedValue(mockSekolah as any);
      const findManySpy = jest
        .spyOn(prisma.berita, 'findMany')
        .mockResolvedValue([]);

      await service.findList(
        'sekolah-uuid',
        undefined,
        undefined,
        'terpopuler',
      );

      expect(findManySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { views: 'desc' },
        }),
      );
    });
  });

  describe('findDetail', () => {
    it('should throw NotFoundException if berita not found', async () => {
      jest
        .spyOn(prisma.sekolah, 'findUnique')
        .mockResolvedValue(mockSekolah as any);
      jest
        .spyOn(prisma.berita, 'updateMany')
        .mockResolvedValue({ count: 0 } as any);
      jest.spyOn(prisma.berita, 'findFirst').mockResolvedValue(null);

      await expect(service.findDetail('uuid', 'invalid-slug')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return berita detail and increment views', async () => {
      jest
        .spyOn(prisma.sekolah, 'findUnique')
        .mockResolvedValue(mockSekolah as any);
      const updateSpy = jest
        .spyOn(prisma.berita, 'updateMany')
        .mockResolvedValue({ count: 1 } as any);
      jest
        .spyOn(prisma.berita, 'findFirst')
        .mockResolvedValue(mockBerita[0] as any);

      const result = await service.findDetail('uuid', 'berita-1');

      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { views: { increment: 1 } },
        }),
      );
      expect(result.data.title).toBe('Berita 1');
      expect(result.data.thumbnail_url).toBeDefined();
    });
  });
});
