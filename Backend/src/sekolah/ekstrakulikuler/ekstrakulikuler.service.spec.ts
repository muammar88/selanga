import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  createPrismaMock,
  MockPrismaService,
} from 'src/prisma/prisma.mock';
import { PrismaService } from 'src/prisma/prisma.service';
import { EkstrakulikulerService } from './ekstrakulikuler.service';

describe('EkstrakulikulerService tenant isolation', () => {
  let service: EkstrakulikulerService;
  let prisma: MockPrismaService;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EkstrakulikulerService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get(EkstrakulikulerService);
  });

  it('scopes detail lookup to the authenticated school', async () => {
    prisma.ekstrakurikuler.findFirst.mockResolvedValue({
      id: 7,
      sekolah_id: 2,
      name: 'Pramuka',
    } as any);

    const result = await service.findOne(7, 2);

    expect(result.id).toBe(7);
    expect(prisma.ekstrakurikuler.findFirst).toHaveBeenCalledWith({
      where: { id: 7, sekolah_id: 2 },
    });
  });

  it('does not expose another school record through the resource ID', async () => {
    prisma.ekstrakurikuler.findFirst.mockResolvedValue(null);

    await expect(service.findOne(7, 1)).rejects.toThrow(NotFoundException);
    expect(prisma.ekstrakurikuler.findFirst).toHaveBeenCalledWith({
      where: { id: 7, sekolah_id: 1 },
    });
  });
});
