import { Test, TestingModule } from '@nestjs/testing';
import { PpdbService } from './ppdb.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { SekolahService } from '../sekolah.service';
import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { PpdbStorageService } from 'src/public/ppdb/ppdb-storage.service';

describe('PpdbService', () => {
  let service: PpdbService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();
    const sekolahServiceMock = {
      getSekolahId: jest.fn().mockResolvedValue(1),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PpdbService,
        { provide: PpdbStorageService, useValue: {} },
        { provide: PrismaService, useValue: prismaMock },
        { provide: SekolahService, useValue: sekolahServiceMock },
      ],
    }).compile();

    service = module.get<PpdbService>(PpdbService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return list of ppdb and total', async () => {
      prismaMock.ppdb.findMany.mockResolvedValue([
        { id: 1, name: 'PPDB 2025' },
      ] as any);
      prismaMock.ppdb.count.mockResolvedValue(1);

      const result = await service.findAll('uuid-123');
      expect(result.data.total).toBe(1);
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.ppdb.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.findAll('uuid-123')).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('create', () => {
    it('should create ppdb successfully', async () => {
      prismaMock.$transaction.mockResolvedValue([{}, { id: 1 }]);
      const dto = {
        name: 'PPDB 2025',
        tahun_ajaran_id: 1,
        start_date: '2025-01-01',
        end_date: '2025-06-01',
      } as any;

      const result = await service.create('uuid-123', dto);
      expect(result.success).toBe(true);
      expect(prismaMock.ppdb.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            start_date: new Date('2025-01-01T00:00:00.000Z'),
            end_date: new Date('2025-06-01T00:00:00.000Z'),
          }),
        }),
      );
    });

    it.each([
      ['2025-02-30', '2025-06-01'],
      ['2025-06-01', '2025-01-01'],
    ])(
      'rejects invalid schedule %s through %s without mutations',
      async (start_date, end_date) => {
        const dto = {
          name: 'PPDB 2025',
          tahun_ajaran_id: 1,
          start_date,
          end_date,
        } as any;

        await expect(service.create('uuid-123', dto)).rejects.toThrow(
          BadRequestException,
        );
        expect(prismaMock.ppdb.updateMany).not.toHaveBeenCalled();
        expect(prismaMock.ppdb.create).not.toHaveBeenCalled();
        expect(prismaMock.$transaction).not.toHaveBeenCalled();
      },
    );
  });

  describe('update', () => {
    beforeEach(() => {
      prismaMock.ppdb.findFirst.mockResolvedValue({
        id: 10,
        sekolah_id: 1,
        active: true,
        start_date: new Date('2025-01-01T00:00:00.000Z'),
        end_date: new Date('2025-06-01T00:00:00.000Z'),
      } as any);
      prismaMock.$transaction.mockResolvedValue([{}, {}] as any);
    });

    it('validates a partial start date against the stored end date', async () => {
      await expect(
        service.update(10, 'uuid-123', {
          start_date: '2025-07-01',
        }),
      ).rejects.toThrow('Tanggal mulai PPDB tidak boleh setelah');

      expect(prismaMock.ppdbAlur.deleteMany).not.toHaveBeenCalled();
      expect(prismaMock.ppdb.update).not.toHaveBeenCalled();
      expect(prismaMock.$transaction).not.toHaveBeenCalled();
    });

    it('writes a valid partial date while preserving omitted fields', async () => {
      const result = await service.update(10, 'uuid-123', {
        start_date: '2025-02-01',
      });

      expect(result.success).toBe(true);
      expect(prismaMock.ppdb.update).toHaveBeenCalledWith({
        where: { id: 10 },
        data: expect.objectContaining({
          start_date: new Date('2025-02-01T00:00:00.000Z'),
        }),
      });
      expect(prismaMock.ppdb.update.mock.calls[0][0].data).not.toHaveProperty(
        'end_date',
      );
      expect(prismaMock.ppdbAlur.deleteMany).not.toHaveBeenCalled();
    });

    it('replaces alur only when the alur field is provided', async () => {
      const alur = [
        {
          num: 1,
          icon: 'check',
          title: 'Pendaftaran',
          description: 'Isi formulir',
          status: 'active',
        },
      ];

      await service.update(10, 'uuid-123', { alur });

      expect(prismaMock.ppdbAlur.deleteMany).toHaveBeenCalledWith({
        where: { ppdb_id: 10 },
      });
      expect(prismaMock.ppdb.update).toHaveBeenCalledWith({
        where: { id: 10 },
        data: expect.objectContaining({
          ppdbAlur: {
            create: alur,
          },
        }),
      });
    });

    it('rejects impossible calendar dates before mutating', async () => {
      await expect(
        service.update(10, 'uuid-123', {
          end_date: '2025-02-30',
        }),
      ).rejects.toThrow('Tanggal mulai atau akhir PPDB tidak valid.');

      expect(prismaMock.ppdbAlur.deleteMany).not.toHaveBeenCalled();
      expect(prismaMock.ppdb.update).not.toHaveBeenCalled();
    });
  });
});
