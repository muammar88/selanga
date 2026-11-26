import { Test, TestingModule } from '@nestjs/testing';
import { SekolahService } from './sekolah.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { NotFoundException } from '@nestjs/common';

describe('SekolahService', () => {
  let service: SekolahService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SekolahService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<SekolahService>(SekolahService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findOneByUUID', () => {
    it('should return sekolah if found', async () => {
      const mockSekolah = { id: 1, uuid: 'uuid-123', name: 'SMA 1' };
      prismaMock.sekolah.findUnique.mockResolvedValue(mockSekolah as any);

      const result = await service.findOneByUUID('uuid-123');
      expect(result.uuid).toBe('uuid-123');
    });

    it('should throw NotFoundException if sekolah not found', async () => {
      prismaMock.sekolah.findUnique.mockResolvedValue(null);
      await expect(service.findOneByUUID('uuid-123')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getSekolahId', () => {
    it('should return id if found', async () => {
      prismaMock.sekolah.findUnique.mockResolvedValue({ id: 10 } as any);
      const id = await service.getSekolahId('uuid-123');
      expect(id).toBe(10);
    });
  });

  describe('index', () => {
    it('should return menus and sekolah data for admin', async () => {
      prismaMock.menu.findMany.mockResolvedValue([]);
      prismaMock.tab.findMany.mockResolvedValue([]);
      prismaMock.sekolah.findUnique.mockResolvedValue({
        id: 1,
        uuid: 'uuid-123',
        name: 'SMA 1',
        meta: {
          colors: { primary: '#FFFFFF', secondary: '#0D4F82' },
          sidebar_building_image:
            '/public/sekolah/1/sidebar_building_image/building.webp',
        },
        access_token: 'dummy-stored-access',
        refresh_token: 'dummy-stored-refresh',
        jwt_secret_sekolah: 'dummy-jwt-secret',
      } as any);

      const result = await service.index('uuid-123', 1, 'admin');
      expect(result.data.sekolah.name).toBe('SMA 1');
      expect(result.data.menus).toEqual([]);
      expect(result.data.sekolah).not.toHaveProperty('access_token');
      expect(result.data.sekolah).not.toHaveProperty('refresh_token');
      expect(result.data.sekolah).not.toHaveProperty('jwt_secret_sekolah');
      expect(result.data.sekolah.meta).toEqual({
        colors: { primary: '#FFFFFF', secondary: '#0D4F82' },
        sidebar_building_image:
          '/public/sekolah/1/sidebar_building_image/building.webp',
      });
    });

    it('should filter menus for non-admin role', async () => {
      const mockPegawai = {
        id: 1,
        userSekolah: [
          {
            groupSekolah: {
              access: { menus: [1], tabs: [], submenus: [] },
            },
          },
        ],
      };
      const mockMenus = [
        { id: 1, title: 'Menu 1', submenus: [] },
        { id: 2, title: 'Menu 2', submenus: [] },
      ];

      prismaMock.pegawai.findFirst.mockResolvedValue(mockPegawai as any);
      prismaMock.menu.findMany.mockResolvedValue(mockMenus as any);
      prismaMock.tab.findMany.mockResolvedValue([]);
      prismaMock.sekolah.findUnique.mockResolvedValue({
        id: 1,
        uuid: 'uuid-123',
      } as any);

      const result = await service.index('uuid-123', 1, 'pegawai');
      expect(result.data.menus.length).toBe(1);
      expect(result.data.menus[0].id).toBe(1);
    });
  });
});
