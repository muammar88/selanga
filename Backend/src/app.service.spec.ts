import { Test, TestingModule } from '@nestjs/testing';
import { AppService } from './app.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { NotFoundException } from '@nestjs/common';

describe('AppService', () => {
  let service: AppService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [AppService, { provide: PrismaService, useValue: prismaMock }],
    }).compile();

    service = module.get<AppService>(AppService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('checkDomain', () => {
    it('should throw NotFoundException if domain is empty', async () => {
      await expect(service.checkDomain('')).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if domain is not found in database', async () => {
      prismaMock.site.findFirst.mockResolvedValue(null);
      await expect(service.checkDomain('unknown.com')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return selanga type if site type is not sekolah', async () => {
      const mockSite = {
        id: 1,
        url: 'http://selanga.com',
        type: 'admin',
        sekolah: [],
      };
      prismaMock.site.findFirst.mockResolvedValue(mockSite as any);

      const result = await service.checkDomain('selanga.com');
      expect(result.data.exist).toBe(true);
      expect(result.data.type).toBe('selanga');
      expect(result.data.uuid).toBeUndefined();
    });

    it('should return sekolah type and uuid if site type is sekolah', async () => {
      const mockSite = {
        id: 1,
        url: 'http://sman9abdya.com',
        type: 'sekolah',
        sekolah: [{ uuid: 'uuid-123' }],
      };
      prismaMock.site.findFirst.mockResolvedValue(mockSite as any);

      const result = await service.checkDomain('sman9abdya.com');
      expect(result.data.exist).toBe(true);
      expect(result.data.type).toBe('sekolah');
      expect(result.data.uuid).toBe('uuid-123');
    });

    it('mencari URL alias seed dengan protokol dan port secara persis', async () => {
      prismaMock.site.findFirst.mockResolvedValue({
        id: 1,
        url: 'http://selanga.local:5173',
        ssl: 'https://selanga.local:5173',
        type: 'selanga',
        sekolah: [],
      } as any);

      await service.checkDomain('http://selanga.local:5173');

      expect(prismaMock.site.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            OR: [
              { url: 'http://selanga.local:5173' },
              { ssl: 'http://selanga.local:5173' },
            ],
          },
          select: {
            type: true,
            sekolah: {
              select: { uuid: true },
              take: 1,
            },
          },
        }),
      );
    });
  });
});
