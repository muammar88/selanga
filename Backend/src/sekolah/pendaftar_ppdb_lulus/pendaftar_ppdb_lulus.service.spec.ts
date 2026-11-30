import { Test, TestingModule } from '@nestjs/testing';
import { PendaftarPpdbLulusService } from './pendaftar_ppdb_lulus.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { SekolahService } from '../sekolah.service';
import { Prisma } from '@prisma/client';

describe('PendaftarPpdbLulusService', () => {
  let service: PendaftarPpdbLulusService;
  let prismaMock: MockPrismaService;
  let sekolahServiceMock: Partial<SekolahService>;

  beforeEach(async () => {
    prismaMock = createPrismaMock();
    sekolahServiceMock = {};

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PendaftarPpdbLulusService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: SekolahService, useValue: sekolahServiceMock },
      ],
    }).compile();

    service = module.get<PendaftarPpdbLulusService>(PendaftarPpdbLulusService);
    prismaMock.$transaction.mockImplementation(async (callback) =>
      callback(prismaMock),
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return list of passed applicants and total', async () => {
      const mockPendaftar = [{ id: 1, name: 'Siswa A' }];
      prismaMock.pendaftarPpdb.findMany.mockResolvedValue(mockPendaftar as any);
      prismaMock.pendaftarPpdb.count.mockResolvedValue(1);

      const result = await service.findAll('uuid-123', 'Siswa', 1, 1, 10);

      expect(result.data.list.length).toBe(1);
      expect(result.data.total).toBe(1);
      expect(prismaMock.pendaftarPpdb.findMany).toHaveBeenCalled();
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

  describe('unpass', () => {
    it('should update status to pending', async () => {
      prismaMock.pendaftarPpdb.findFirst.mockResolvedValue({ id: 1 } as any);
      prismaMock.pendaftarPpdb.update.mockResolvedValue({
        id: 1,
        status_lulus: 'pending',
      } as any);

      const result = await service.unpass(1, 1);
      expect(result.status_lulus).toBe('pending');
      expect(prismaMock.pendaftarPpdb.findFirst).toHaveBeenCalledWith({
        where: { id: 1, sekolah_id: 1 },
      });
    });

    it('should throw NotFoundException if not found', async () => {
      prismaMock.pendaftarPpdb.findFirst.mockResolvedValue(null);
      await expect(service.unpass(99, 1)).rejects.toThrow(NotFoundException);
      expect(prismaMock.pendaftarPpdb.update).not.toHaveBeenCalled();
    });
  });

  describe('migrate', () => {
    const sekolahId = 1;
    const tahunAjaranId = 2;
    const parentId = 3;
    const siswaId = 4;

    const createPendaftar = (overrides: Record<string, unknown> = {}) =>
      ({
        id: 1,
        status_lulus: 'lulus',
        sekolah_id: sekolahId,
        name: 'Calon Siswa',
        siswa_id: null,
        siswa: null,
        ppdb: {
          sekolah_id: sekolahId,
          tahun_ajaran_id: tahunAjaranId,
          tahunAjaran: {
            sekolah_id: sekolahId,
          },
        },
        ...overrides,
      }) as any;

    const createSiswa = (overrides: Record<string, unknown> = {}) =>
      ({
        id: siswaId,
        sekolah_id: sekolahId,
        parent_id: parentId,
        name: 'Siswa Tersimpan',
        parent: {
          id: parentId,
          sekolah_id: sekolahId,
        },
        ...overrides,
      }) as any;

    const prismaError = (code: 'P2002' | 'P2034') =>
      new Prisma.PrismaClientKnownRequestError('test error', {
        code,
        clientVersion: '6.19.2',
      });

    it('migrates a passed applicant in one serializable transaction', async () => {
      prismaMock.pendaftarPpdb.findFirst.mockResolvedValue(createPendaftar());

      prismaMock.parent.findFirst.mockResolvedValue({ id: parentId } as any);
      prismaMock.siswa.create.mockResolvedValue({
        id: siswaId,
        name: 'Calon Siswa',
      } as any);
      prismaMock.pendaftarPpdb.updateMany.mockResolvedValue({
        count: 1,
      } as any);

      const result = await service.migrate('uuid-123', 1);
      expect(result.message).toBe('Berhasil migrasi pendaftar ke siswa');
      expect(result.data.name).toBe('Calon Siswa');
      expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
      expect(prismaMock.$transaction).toHaveBeenCalledWith(
        expect.any(Function),
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
      expect(prismaMock.siswa.create).toHaveBeenCalledWith({
        data: {
          sekolah_id: sekolahId,
          parent_id: parentId,
          name: 'Calon Siswa',
          gender: 'laki_laki',
          birth_place: null,
          birth_date: null,
          address: null,
          level: 1,
          status: 'aktif',
          tahun_ajaran_id: tahunAjaranId,
        },
      });
      expect(prismaMock.pendaftarPpdb.updateMany).toHaveBeenCalledWith({
        where: {
          id: 1,
          sekolah_id: sekolahId,
          siswa_id: null,
        },
        data: {
          siswa_id: siswaId,
        },
      });
    });

    it('deterministically creates a dummy parent inside the transaction', async () => {
      prismaMock.pendaftarPpdb.findFirst.mockResolvedValue(createPendaftar());

      prismaMock.parent.findFirst.mockResolvedValue(null);
      prismaMock.parent.create.mockResolvedValue({ id: parentId } as any);
      prismaMock.siswa.create.mockResolvedValue({ id: siswaId } as any);
      prismaMock.pendaftarPpdb.updateMany.mockResolvedValue({
        count: 1,
      } as any);

      await service.migrate('uuid-123', 1);

      expect(prismaMock.parent.findFirst).toHaveBeenCalledWith({
        where: {
          sekolah_id: sekolahId,
          name: 'Orang Tua Dummy (Migrasi PPDB)',
        },
        orderBy: {
          id: 'asc',
        },
      });
      expect(prismaMock.parent.create).toHaveBeenCalledWith({
        data: {
          sekolah_id: sekolahId,
          name: 'Orang Tua Dummy (Migrasi PPDB)',
          gender: 'laki_laki',
        },
      });
    });

    it('returns the existing student without writes or overwriting edits', async () => {
      const existingSiswa = createSiswa({ name: 'Nama Hasil Edit' });
      prismaMock.pendaftarPpdb.findFirst.mockResolvedValue(
        createPendaftar({
          siswa_id: siswaId,
          siswa: existingSiswa,
        }),
      );

      const result = await service.migrate('uuid-123', 1);

      expect(result.data).toBe(existingSiswa);
      expect(result.data.name).toBe('Nama Hasil Edit');
      expect(prismaMock.parent.findFirst).not.toHaveBeenCalled();
      expect(prismaMock.parent.create).not.toHaveBeenCalled();
      expect(prismaMock.siswa.create).not.toHaveBeenCalled();
      expect(prismaMock.pendaftarPpdb.updateMany).not.toHaveBeenCalled();
    });

    it('keeps idempotency when applicant status changes after migration', async () => {
      prismaMock.pendaftarPpdb.findFirst.mockResolvedValue(
        createPendaftar({
          status_lulus: 'tidak_lulus',
          siswa_id: siswaId,
          siswa: createSiswa(),
        }),
      );

      const result = await service.migrate('uuid-123', 1);

      expect(result.data.id).toBe(siswaId);
      expect(prismaMock.siswa.create).not.toHaveBeenCalled();
      expect(prismaMock.pendaftarPpdb.updateMany).not.toHaveBeenCalled();
    });

    it('rejects an applicant that is not passed without writes', async () => {
      prismaMock.pendaftarPpdb.findFirst.mockResolvedValue(
        createPendaftar({ status_lulus: 'pending' }),
      );

      await expect(service.migrate('uuid-123', 1)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(prismaMock.parent.findFirst).not.toHaveBeenCalled();
      expect(prismaMock.parent.create).not.toHaveBeenCalled();
      expect(prismaMock.siswa.create).not.toHaveBeenCalled();
      expect(prismaMock.pendaftarPpdb.updateMany).not.toHaveBeenCalled();
    });

    it('rejects a missing applicant or an applicant from another school', async () => {
      prismaMock.pendaftarPpdb.findFirst.mockResolvedValue(null);

      await expect(service.migrate('uuid-lain', 999)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prismaMock.pendaftarPpdb.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: 999,
            sekolah: {
              uuid: 'uuid-lain',
            },
          },
        }),
      );
      expect(prismaMock.siswa.create).not.toHaveBeenCalled();
    });

    it('rejects cross-school or broken relationships without creating replacements', async () => {
      prismaMock.pendaftarPpdb.findFirst.mockResolvedValue(
        createPendaftar({
          siswa_id: siswaId,
          siswa: createSiswa({
            sekolah_id: sekolahId + 1,
          }),
        }),
      );

      await expect(service.migrate('uuid-123', 1)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(prismaMock.parent.findFirst).not.toHaveBeenCalled();
      expect(prismaMock.parent.create).not.toHaveBeenCalled();
      expect(prismaMock.siswa.create).not.toHaveBeenCalled();
      expect(prismaMock.pendaftarPpdb.updateMany).not.toHaveBeenCalled();
    });

    it('retries a temporary serialization conflict with a fresh transaction', async () => {
      prismaMock.$transaction
        .mockRejectedValueOnce(prismaError('P2034'))
        .mockImplementationOnce(async (callback) => callback(prismaMock));
      prismaMock.pendaftarPpdb.findFirst.mockResolvedValue(
        createPendaftar({
          siswa_id: siswaId,
          siswa: createSiswa(),
        }),
      );

      const result = await service.migrate('uuid-123', 1);

      expect(result.data.id).toBe(siswaId);
      expect(prismaMock.$transaction).toHaveBeenCalledTimes(2);
      expect(prismaMock.pendaftarPpdb.findFirst).toHaveBeenCalledTimes(1);
    });

    it('stops after exactly three persistent serialization conflicts', async () => {
      prismaMock.$transaction.mockRejectedValue(prismaError('P2034'));

      await expect(service.migrate('uuid-123', 1)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(prismaMock.$transaction).toHaveBeenCalledTimes(3);
    });

    it('maps a unique conflict to a safe conflict without blind retries', async () => {
      prismaMock.$transaction.mockRejectedValue(prismaError('P2002'));

      await expect(service.migrate('uuid-123', 1)).rejects.toMatchObject({
        response: {
          message: 'Migrasi pendaftar mengalami konflik. Silakan coba kembali.',
        },
      });
      expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
    });

    it('maps unexpected errors to a safe internal error', async () => {
      prismaMock.$transaction.mockRejectedValue(new Error('database detail'));

      await expect(service.migrate('uuid-123', 1)).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
    });

    it('does not convert a deliberate business error into a server error', async () => {
      prismaMock.pendaftarPpdb.findFirst.mockResolvedValue(
        createPendaftar({
          ppdb: {
            sekolah_id: sekolahId + 1,
            tahun_ajaran_id: tahunAjaranId,
            tahunAjaran: {
              sekolah_id: sekolahId,
            },
          },
        }),
      );

      const error = await service
        .migrate('uuid-123', 1)
        .catch((value) => value);

      expect(error).toBeInstanceOf(ConflictException);
      expect(error.getStatus()).toBe(409);
    });
  });
});
