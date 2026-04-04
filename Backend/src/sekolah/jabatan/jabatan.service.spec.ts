import { InternalServerErrorException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { JabatanService } from './jabatan.service';

describe('JabatanService', () => {
  let service: JabatanService;
  let prisma: PrismaService;

  const mockPrismaService = {
    jabatanSekolah: {
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JabatanService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<JabatanService>(JabatanService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAllOptions', () => {
    it('should return successfully data array', async () => {
      const mockResult = [{ id: 1, name: 'Guru' }];
      mockPrismaService.jabatanSekolah.findMany.mockResolvedValue(mockResult);

      const result = await service.findAllOptions(1);

      expect(mockPrismaService.jabatanSekolah.findMany).toHaveBeenCalledWith({
        where: { sekolah_id: 1 },
        orderBy: { name: 'asc' },
        select: { id: true, name: true },
      });
      expect(result).toEqual({ data: mockResult });
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockPrismaService.jabatanSekolah.findMany.mockRejectedValue(
        new Error('DB error'),
      );

      await expect(service.findAllOptions(1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
