import { Test, TestingModule } from '@nestjs/testing';
import { PendaftarPpdbService } from './pendaftar_ppdb.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { SekolahService } from '../sekolah.service';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { PpdbRegistrationWindowService } from 'src/public/ppdb/ppdb-registration-window.service';

describe('PendaftarPpdbService', () => {
  let service: PendaftarPpdbService;
  let prismaMock: MockPrismaService;
  let registrationWindowMock: { assertOpen: jest.Mock };

  beforeEach(async () => {
    prismaMock = createPrismaMock();
    const sekolahServiceMock = {
      getSekolahId: jest.fn().mockResolvedValue(1),
      findOneByUUID: jest.fn().mockResolvedValue({ id: 1 }),
    };
    registrationWindowMock = {
      assertOpen: jest.fn().mockResolvedValue({ id: 10, sekolah_id: 1 }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PendaftarPpdbService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: SekolahService, useValue: sekolahServiceMock },
        {
          provide: PpdbRegistrationWindowService,
          useValue: registrationWindowMock,
        },
      ],
    }).compile();

    service = module.get<PendaftarPpdbService>(PendaftarPpdbService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('checks the shared registration window before inserting', async () => {
      prismaMock.pendaftarPpdb.create.mockResolvedValue({
        id: 99,
        name: 'Calon Siswa',
      } as any);

      const result = await service.create('uuid-123', {
        name: 'Calon Siswa',
        ppdb_id: 10,
      });

      expect(registrationWindowMock.assertOpen).toHaveBeenCalledWith(1, 10);
      expect(prismaMock.pendaftarPpdb.create).toHaveBeenCalledWith({
        data: {
          name: 'Calon Siswa',
          ppdb_id: 10,
          sekolah_id: 1,
          status_lulus: 'pending',
        },
      });
      expect(result).toEqual({ id: 99, name: 'Calon Siswa' });
    });

    it('preserves a closed-window BadRequestException', async () => {
      registrationWindowMock.assertOpen.mockRejectedValue(
        new BadRequestException('Pendaftaran PPDB sudah ditutup.'),
      );

      await expect(
        service.create('uuid-123', { name: 'Calon Siswa', ppdb_id: 10 }),
      ).rejects.toThrow('Pendaftaran PPDB sudah ditutup.');
      expect(prismaMock.pendaftarPpdb.create).not.toHaveBeenCalled();
    });

    it('keeps unexpected insert failures as safe internal errors', async () => {
      prismaMock.pendaftarPpdb.create.mockRejectedValue(
        new Error('database down'),
      );

      await expect(
        service.create('uuid-123', { name: 'Calon Siswa', ppdb_id: 10 }),
      ).rejects.toThrow(InternalServerErrorException);
      expect(prismaMock.pendaftarPpdb.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('findAll', () => {
    it('should return list and total', async () => {
      prismaMock.pendaftarPpdb.findMany.mockResolvedValue([
        { id: 1, name: 'Calon Siswa' },
      ] as any);
      prismaMock.pendaftarPpdb.count.mockResolvedValue(1);

      const result = await service.findAll('uuid-123');
      expect(result.data.total).toBe(1);
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.pendaftarPpdb.findMany.mockRejectedValue(
        new Error('DB Error'),
      );
      await expect(service.findAll('uuid-123')).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('tenant-scoped mutations', () => {
    it('does not load an applicant from another school', async () => {
      prismaMock.pendaftarPpdb.findFirst.mockResolvedValue(null);

      await expect(service.findOne(99, 2)).rejects.toThrow(NotFoundException);
      expect(prismaMock.pendaftarPpdb.findFirst).toHaveBeenCalledWith({
        where: { id: 99, sekolah_id: 2 },
        include: { ppdb: true },
      });
    });

    it('does not update or delete another school applicant', async () => {
      prismaMock.pendaftarPpdb.findFirst.mockResolvedValue(null);

      await expect(service.update(99, 2, {})).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.accept(99, 2)).rejects.toThrow(NotFoundException);
      await expect(service.remove(99, 2)).rejects.toThrow(NotFoundException);
      expect(prismaMock.pendaftarPpdb.update).not.toHaveBeenCalled();
      expect(prismaMock.pendaftarPpdb.delete).not.toHaveBeenCalled();
    });
  });
});
