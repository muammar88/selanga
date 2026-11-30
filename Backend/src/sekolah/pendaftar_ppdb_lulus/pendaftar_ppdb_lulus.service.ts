import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { plainToInstance } from 'class-transformer';
import { SekolahService } from '../sekolah.service';
import { FindAllPendaftarPPDB } from '../pendaftar_ppdb/entities/find_all_pendaftar_ppdb.entity';

const MAX_MIGRATION_ATTEMPTS = 3;
const DUMMY_PARENT_NAME = 'Orang Tua Dummy (Migrasi PPDB)';

@Injectable()
export class PendaftarPpdbLulusService {
  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => SekolahService))
    private sekolahService: SekolahService,
  ) {}

  async findAll(
    uuid: string,
    search?: string,
    ppdb_id?: number,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: any[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.PendaftarPpdbWhereInput = {
        sekolah: {
          uuid,
        },
        ...(search
          ? {
              name: {
                contains: search,
                mode: 'insensitive',
              },
            }
          : {}),
        ...(ppdb_id ? { ppdb_id: Number(ppdb_id) } : {}),
        status_lulus: 'lulus',
      };

      const [pendaftarPpdbs, total] = await Promise.all([
        this.prisma.pendaftarPpdb.findMany({
          where,
          orderBy: { name: 'asc' },
          skip,
          take: Number(limit),
          include: {
            sekolah: true,
            ppdb: true,
          },
        }),
        this.prisma.pendaftarPpdb.count({
          where,
        }),
      ]);

      return {
        data: {
          list: plainToInstance(FindAllPendaftarPPDB, pendaftarPpdbs, {
            excludeExtraneousValues: true,
          }),
          total,
        },
      };
    } catch {
      throw new InternalServerErrorException(
        'Gagal mengambil data pendaftar ppdb yang lulus',
      );
    }
  }

  async unpass(id: number, sekolah_id: number) {
    try {
      const existing = await this.prisma.pendaftarPpdb.findFirst({
        where: { id, sekolah_id },
      });
      if (!existing) throw new NotFoundException('Pendaftar tidak ditemukan');

      return await this.prisma.pendaftarPpdb.update({
        where: { id },
        data: {
          status_lulus: 'pending',
        },
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException(
        'Gagal membatalkan status kelulusan',
      );
    }
  }

  async migrate(uuid: string, id: number) {
    for (let attempt = 1; attempt <= MAX_MIGRATION_ATTEMPTS; attempt++) {
      try {
        const siswa = await this.prisma.$transaction(
          (tx) => this.migrateInTransaction(tx, uuid, id),
          {
            isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          },
        );

        return {
          message: 'Berhasil migrasi pendaftar ke siswa',
          data: siswa,
        };
      } catch (error) {
        if (error instanceof HttpException) throw error;

        if (this.isPrismaError(error, 'P2034')) {
          if (attempt < MAX_MIGRATION_ATTEMPTS) continue;

          throw new ConflictException(
            'Migrasi sedang diproses. Silakan coba kembali.',
          );
        }

        if (this.isPrismaError(error, 'P2002')) {
          throw new ConflictException(
            'Migrasi pendaftar mengalami konflik. Silakan coba kembali.',
          );
        }

        console.error(error);
        throw new InternalServerErrorException('Gagal migrasi pendaftar');
      }
    }

    throw new ConflictException(
      'Migrasi sedang diproses. Silakan coba kembali.',
    );
  }

  private async migrateInTransaction(
    tx: Prisma.TransactionClient,
    uuid: string,
    id: number,
  ) {
    const pendaftar = await tx.pendaftarPpdb.findFirst({
      where: {
        id,
        sekolah: {
          uuid,
        },
      },
      include: {
        ppdb: {
          include: {
            tahunAjaran: true,
          },
        },
        siswa: {
          include: {
            parent: true,
          },
        },
      },
    });

    if (!pendaftar) throw new NotFoundException('Pendaftar tidak ditemukan');

    if (
      pendaftar.ppdb.sekolah_id !== pendaftar.sekolah_id ||
      pendaftar.ppdb.tahunAjaran.sekolah_id !== pendaftar.sekolah_id
    ) {
      throw new ConflictException(
        'Relasi pendaftar PPDB tidak konsisten dengan sekolah',
      );
    }

    if (pendaftar.siswa_id !== null) {
      if (!pendaftar.siswa) {
        throw new ConflictException(
          'Relasi siswa pendaftar PPDB tidak konsisten',
        );
      }

      if (
        pendaftar.siswa.sekolah_id !== pendaftar.sekolah_id ||
        pendaftar.siswa.parent.sekolah_id !== pendaftar.sekolah_id
      ) {
        throw new ConflictException(
          'Relasi siswa pendaftar PPDB tidak konsisten dengan sekolah',
        );
      }

      return pendaftar.siswa;
    }

    if (pendaftar.siswa) {
      throw new ConflictException(
        'Relasi siswa pendaftar PPDB tidak konsisten',
      );
    }

    if (pendaftar.status_lulus !== 'lulus') {
      throw new BadRequestException('Pendaftar belum lulus');
    }

    let dummyParent = await tx.parent.findFirst({
      where: {
        sekolah_id: pendaftar.sekolah_id,
        name: DUMMY_PARENT_NAME,
      },
      orderBy: {
        id: 'asc',
      },
    });

    if (!dummyParent) {
      dummyParent = await tx.parent.create({
        data: {
          sekolah_id: pendaftar.sekolah_id,
          name: DUMMY_PARENT_NAME,
          gender: 'laki_laki',
        },
      });
    }

    const siswa = await tx.siswa.create({
      data: {
        sekolah_id: pendaftar.sekolah_id,
        parent_id: dummyParent.id,
        name: pendaftar.name || 'Siswa Baru',
        gender: 'laki_laki',
        birth_place: null,
        birth_date: null,
        address: null,
        level: 1,
        status: 'aktif',
        tahun_ajaran_id: pendaftar.ppdb.tahun_ajaran_id,
      },
    });

    const linked = await tx.pendaftarPpdb.updateMany({
      where: {
        id: pendaftar.id,
        sekolah_id: pendaftar.sekolah_id,
        siswa_id: null,
      },
      data: {
        siswa_id: siswa.id,
      },
    });

    if (linked.count !== 1) {
      throw new ConflictException(
        'Pendaftar sudah diproses. Silakan coba kembali.',
      );
    }

    return siswa;
  }

  private isPrismaError(
    error: unknown,
    code: string,
  ): error is Prisma.PrismaClientKnownRequestError {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === code
    );
  }
}
