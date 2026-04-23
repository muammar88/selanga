import {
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

  async unpass(id: number) {
    try {
      const existing = await this.prisma.pendaftarPpdb.findUnique({
        where: { id },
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

  async migrate(id: number) {
    try {
      const pendaftar = await this.prisma.pendaftarPpdb.findUnique({
        where: { id },
        include: {
          ppdb: true,
        },
      });

      if (!pendaftar) throw new NotFoundException('Pendaftar tidak ditemukan');
      if (pendaftar.status_lulus !== 'lulus')
        throw new InternalServerErrorException('Pendaftar belum lulus');
   

      let dummyParent = await this.prisma.parent.findFirst({
        where: {
          sekolah_id: pendaftar.sekolah_id,
          name: 'Orang Tua Dummy (Migrasi PPDB)',
        },
      });

      if (!dummyParent) {
        dummyParent = await this.prisma.parent.create({
          data: {
            sekolah_id: pendaftar.sekolah_id,
            name: 'Orang Tua Dummy (Migrasi PPDB)',
            gender: 'laki_laki',
          },
        });
      }

      const siswa = await this.prisma.siswa.create({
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

      await this.prisma.pendaftarPpdb.update({
        where: { id },
        data: {
          siswa_id: siswa.id,
        },
      });

      return {
        message: 'Berhasil migrasi pendaftar ke siswa',
        data: siswa,
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      if (error instanceof InternalServerErrorException) throw error;
      console.error(error);
      throw new InternalServerErrorException('Gagal migrasi pendaftar');
    }
  }
}
