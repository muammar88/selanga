import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { BelumBayarSppService } from './belum-bayar-spp.service';

const mockPrismaService = {
  siswa: {
    findMany: jest.fn(),
  },
};

describe('BelumBayarSppService', () => {
  let service: BelumBayarSppService;
  let prisma: typeof mockPrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BelumBayarSppService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = await module.resolve<BelumBayarSppService>(BelumBayarSppService);
    prisma = await module.resolve(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    const sekolah_id = 1;

    it('should query with unpaid spp from siswa to only get unpaid bills', async () => {
      const mockData = [
        {
          id: 1,
          name: 'Siswa 1',
          nis: '123',
          kelas: { name: 'Kelas 1' },
          parent: { name: 'Parent 1', telegram: 'test' },
          sppSiswa: [
            {
              id: 9,
              amount_billed: 100,
              billing_month: 'Feb',
              billing_year: '2024',
            },
          ],
        },
      ];

      prisma.siswa.findMany.mockResolvedValue(mockData);

      const result = await service.findAll(sekolah_id, undefined, undefined, 2);

      expect(result.data.list).toHaveLength(1);
      expect(result.data.last_id).toBeNull();
      expect(prisma.siswa.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            sekolah_id,
            sppSiswa: {
              some: { paid_at: null },
            },
          }),
        }),
      );
    });
  });
});
