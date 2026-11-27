import { Test, TestingModule } from '@nestjs/testing';
import { SistemLogsService } from './sistem-logs.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { InternalServerErrorException } from '@nestjs/common';

describe('SistemLogsService', () => {
  let service: SistemLogsService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();
    prismaMock.$transaction.mockImplementation(async (operations: any) =>
      Promise.all(operations),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SistemLogsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<SistemLogsService>(SistemLogsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return list of logs and total', async () => {
      const mockLogs = [
        {
          id: 1,
          action: 'LOGIN',
          module: 'AUTH',
          description: 'User login',
          created_at: new Date('2025-01-01'),
        },
      ];
      prismaMock.logs.findMany.mockResolvedValue(mockLogs as any);
      prismaMock.logs.count.mockResolvedValue(1);

      const result = await service.findAll(1, 'LOGIN', 1, 10);

      expect(result.data.list.length).toBe(1);
      expect(result.data.total).toBe(1);
      expect(result.data.list[0].created_at_formatted).toBeDefined();
      expect(prismaMock.logs.findMany).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.logs.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.findAll(1)).rejects.toThrow(InternalServerErrorException);
    });
  });
});
