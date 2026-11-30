import { Test, TestingModule } from '@nestjs/testing';
import { CorsService } from './cors.service';
import { PrismaService } from '../../prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from '../../prisma/prisma.mock';

describe('CorsService', () => {
  let service: CorsService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CorsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<CorsService>(CorsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('loadOrigins', () => {
    it('should load origins from database', async () => {
      const mockSites = [
        { url: 'http://example.com', ssl: 'https://example.com' },
        { url: 'http://test.com', ssl: null },
      ];
      prismaMock.site.findMany.mockResolvedValue(mockSites as any);

      await service.loadOrigins();

      expect(service.isAllowed('http://example.com')).toBe(true);
      expect(service.isAllowed('https://example.com')).toBe(true);
      expect(service.isAllowed('http://test.com')).toBe(true);
      expect(service.isAllowed('http://unknown.com')).toBe(false);
      expect(prismaMock.site.findMany).toHaveBeenCalledWith({
        select: { url: true, ssl: true },
      });
    });

    it('should handle errors when loading origins', async () => {
      prismaMock.site.findMany.mockRejectedValue(new Error('DB Error'));
      const loggerSpy = jest.spyOn((service as any).logger, 'error');

      await service.loadOrigins();

      expect(loggerSpy).toHaveBeenCalledWith(
        'Failed to load CORS origins: Error',
      );
    });
  });

  describe('isAllowed', () => {
    it('should return true if no origin provided', () => {
      expect(service.isAllowed()).toBe(true);
    });

    it('should return true for allowed origin', async () => {
      prismaMock.site.findMany.mockResolvedValue([
        { url: 'http://allowed.com', ssl: null },
      ] as any);
      await service.loadOrigins();
      expect(service.isAllowed('http://allowed.com')).toBe(true);
    });

    it('should return false for disallowed origin', async () => {
      prismaMock.site.findMany.mockResolvedValue([
        { url: 'http://allowed.com', ssl: null },
      ] as any);
      await service.loadOrigins();
      expect(service.isAllowed('http://disallowed.com')).toBe(false);
    });

    it('should handle normalization', async () => {
      prismaMock.site.findMany.mockResolvedValue([
        { url: 'http://Example.Com/', ssl: null },
      ] as any);
      await service.loadOrigins();
      expect(service.isAllowed('https://example.com')).toBe(true);
    });

    it('menerima alias local dengan port dari fixture Site', async () => {
      prismaMock.site.findMany.mockResolvedValue([
        {
          url: 'http://selanga.local:5173',
          ssl: 'https://selanga.local:5173',
        },
        {
          url: 'http://sman9abdya.local:3000',
          ssl: 'https://sman9abdya.local:3000',
        },
      ] as any);
      await service.loadOrigins();

      expect(service.isAllowed('http://selanga.local:5173')).toBe(true);
      expect(service.isAllowed('https://selanga.local:5173')).toBe(true);
      expect(service.isAllowed('http://sman9abdya.local:3000')).toBe(true);
      expect(service.isAllowed('https://sman9abdya.local:3000')).toBe(true);
    });
  });
});
