import { Test, TestingModule } from '@nestjs/testing';
import { SiteController } from './app.controller';
import { PrismaService } from './prisma/prisma.service';

describe('SiteController', () => {
  let siteController: SiteController;
  let prisma: PrismaService;

  const mockPrismaService = {
    site: {
      findFirst: jest.fn(),
    },
  };

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [SiteController],
      providers: [
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    siteController = app.get<SiteController>(SiteController);
    prisma = app.get<PrismaService>(PrismaService);
  });

  describe('checkDomain', () => {
    it('should return site data when domain exists', async () => {
      const mockSite = { id: 1, name: 'Test Site', url: 'test.com' };
      jest.spyOn(prisma.site, 'findFirst').mockResolvedValue(mockSite);

      const result = await siteController.checkDomain('test.com');

      expect(result).toEqual(mockSite);
      expect(prisma.site.findFirst).toHaveBeenCalledWith({
        where: { url: 'test.com' },
      });
    });

    it('should throw NotFoundException when domain not found', async () => {
      jest.spyOn(prisma.site, 'findFirst').mockResolvedValue(null);

      await expect(
        siteController.checkDomain('nonexistent.com'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
