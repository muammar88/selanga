import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { randomUUID } from 'crypto';
import fs from 'fs';
import moment from 'moment';
import 'moment/locale/id';
import path from 'path';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateSiswaDto } from './dto/create.dto';
import { SISWA_PRINT_BATCH_LIMIT } from './dto/print-data.dto';
import { UpdateSiswaDto } from './dto/update.dto';
import { SiswaEntity } from './entities/siswa.entity';

import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class SiswaService {
  private readonly uploadBasePath = path.join(
    process.cwd(),
    'uploads',
    'sekolah',
  );

  constructor(private prisma: PrismaService) {}

  private getSekolahSiswaPath(sekolah_id: number): string {
    const dirPath = path.join(
      this.uploadBasePath,
      sekolah_id.toString(),
      'siswa',
    );
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    return dirPath;
  }

  private async processAndSaveImage(
    file: Express.Multer.File,
    sekolah_id: number,
  ): Promise<{ filename: string }> {
    const dirPath = this.getSekolahSiswaPath(sekolah_id);
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    const filename = `${uniqueSuffix}${ext}`;
    const filePath = path.join(dirPath, filename);

    await fs.promises.writeFile(filePath, file.buffer);

    return { filename };
  }

  private async deleteFile(filename: string, sekolah_id: number) {
    try {
      const dirPath = this.getSekolahSiswaPath(sekolah_id);
      const filePath = path.join(dirPath, filename);
      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
      }
    } catch (error) {
      console.error('Gagal menghapus file:', error);
    }
  }

  async findAll(
    sekolah_id: number,
    search?: string,
    page: number = 1,
    limit: number = 10,
    kelas_id?: number | null,
  ): Promise<{ data: { list: any[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      if (kelas_id !== undefined && kelas_id !== null) {
        const kelas = await this.prisma.kelas.findFirst({
          where: { id: kelas_id, sekolah_id },
          select: { id: true },
        });
        if (!kelas) {
          throw new BadRequestException(
            'Kelas tidak ditemukan pada sekolah ini',
          );
        }
      }

      const where: Prisma.SiswaWhereInput = {
        sekolah_id,
        ...(kelas_id === null
          ? { kelas_id: null }
          : kelas_id !== undefined
            ? { kelas_id }
            : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' as const } },
                { nis: { contains: search, mode: 'insensitive' as const } },
              ],
            }
          : {}),
      };

      const [siswas, total] = await Promise.all([
        this.prisma.siswa.findMany({
          where,
          include: {
            kelas: true,
            parent: true,
          },
          orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
          skip,
          take: Number(limit),
        }),
        this.prisma.siswa.count({ where }),
      ]);

      return {
        data: {
          list: siswas.map((siswa) => ({
            id: siswa.id,
            name: siswa.name,
            nis: siswa.nis,
            photo: siswa.photo,
            gender: siswa.gender,
            level: siswa.level,
            status: siswa.status,
            kelas_id: siswa.kelas_id,
            kelas: siswa.kelas?.name,
            parent: siswa.parent?.name,
            updated_at: siswa.updated_at
              ? moment(siswa.updated_at).format('DD MMMM YYYY')
              : null,
          })),
          total,
        },
      };
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new InternalServerErrorException('Gagal mengambil data siswa');
    }
  }

  async findOne(id: number, sekolah_id: number): Promise<SiswaEntity> {
    try {
      const siswa = await this.prisma.siswa.findFirst({
        where: { id, sekolah_id },
      });

      if (!siswa) {
        throw new NotFoundException(`Siswa dengan ID ${id} tidak ditemukan`);
      }

      return plainToInstance(SiswaEntity, siswa);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail siswa');
    }
  }

  async getQr(sekolah_id: number, id: number) {
    let siswa = await this.prisma.siswa.findFirst({
      where: { id, sekolah_id },
      select: {
        id: true,
        name: true,
        nis: true,
        status: true,
        qr_token: true,
      },
    });
    if (!siswa) {
      throw new NotFoundException('Siswa tidak ditemukan pada sekolah ini');
    }

    if (!siswa.qr_token) {
      // Conditional update makes first-time issuance idempotent under parallel
      // requests without replacing a token that another request just issued.
      await this.prisma.siswa.updateMany({
        where: { id, sekolah_id, qr_token: null },
        data: { qr_token: randomUUID() },
      });
      siswa = await this.prisma.siswa.findFirst({
        where: { id, sekolah_id },
        select: {
          id: true,
          name: true,
          nis: true,
          status: true,
          qr_token: true,
        },
      });
    }
    if (!siswa?.qr_token) {
      throw new InternalServerErrorException('QR siswa gagal diterbitkan');
    }

    return {
      siswa_id: siswa.id,
      name: siswa.name,
      nis: siswa.nis,
      status: siswa.status,
      format: 'selanga:student:v1',
      qr_payload: `selanga:student:v1:${siswa.qr_token}`,
    };
  }

  async preparePrintData(sekolah_id: number, requestedIds: number[]) {
    if (
      requestedIds.length > SISWA_PRINT_BATCH_LIMIT ||
      requestedIds.some((id) => !Number.isSafeInteger(id) || id < 1)
    ) {
      throw new BadRequestException(
        `ID siswa tidak valid atau melebihi batas ${SISWA_PRINT_BATCH_LIMIT} siswa per permintaan`,
      );
    }
    const ids = Array.from(new Set(requestedIds));
    if (ids.length === 0) {
      throw new BadRequestException('Pilih minimal satu siswa');
    }

    try {
      const initial = await this.prisma.siswa.findMany({
        where: { sekolah_id, id: { in: ids } },
        select: { id: true, qr_token: true },
      });
      if (initial.length !== ids.length) {
        throw new NotFoundException(
          'Sebagian siswa tidak lagi tersedia. Muat ulang daftar sebelum mencetak.',
        );
      }

      const needQr = initial.filter((siswa) => !siswa.qr_token);
      let cursor = 0;
      const workers = Array.from(
        { length: Math.min(10, needQr.length) },
        async () => {
          while (cursor < needQr.length) {
            const siswa = needQr[cursor++];
            if (!siswa) break;
            await this.prisma.siswa.updateMany({
              where: {
                id: siswa.id,
                sekolah_id,
                qr_token: null,
              },
              data: { qr_token: randomUUID() },
            });
          }
        },
      );
      await Promise.all(workers);

      const prepared = await this.prisma.siswa.findMany({
        where: { sekolah_id, id: { in: ids } },
        select: {
          id: true,
          name: true,
          nis: true,
          photo: true,
          birth_place: true,
          birth_date: true,
          address: true,
          qr_token: true,
          kelas: { select: { name: true } },
        },
      });
      if (
        prepared.length !== ids.length ||
        prepared.some((siswa) => !siswa.qr_token)
      ) {
        throw new NotFoundException(
          'Sebagian siswa tidak lagi tersedia. Muat ulang daftar sebelum mencetak.',
        );
      }

      const byId = new Map(prepared.map((siswa) => [siswa.id, siswa]));
      return ids.map((id) => {
        const siswa = byId.get(id)!;
        return {
          id: siswa.id,
          name: siswa.name,
          nis: siswa.nis,
          photo: siswa.photo,
          birth_place: siswa.birth_place,
          birth_date: siswa.birth_date?.toISOString() ?? null,
          address: siswa.address,
          kelas: siswa.kelas?.name ?? null,
          qr_payload: `selanga:student:v1:${siswa.qr_token}`,
        };
      });
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Gagal menyiapkan data cetak siswa',
      );
    }
  }

  async create(
    sekolah_id: number,
    createSiswaDto: CreateSiswaDto,
    photoFile?: Express.Multer.File,
  ): Promise<SiswaEntity> {
    try {
      const { birth_date, photo, status_siswa, ...rest } = createSiswaDto;
      await this.assertRelationsInSchool(sekolah_id, {
        parent_id: createSiswaDto.parent_id,
        kelas_id: createSiswaDto.kelas_id,
        tahun_ajaran_id: createSiswaDto.tahun_ajaran_id,
      });

      let photoPath: string | null = null;
      if (photoFile) {
        const { filename } = await this.processAndSaveImage(
          photoFile,
          sekolah_id,
        );
        photoPath = `/public/sekolah/${sekolah_id}/siswa/${filename}`;
      }

      const siswa = await this.prisma.siswa.create({
        data: {
          ...rest,
          sekolah_id,
          photo: photoPath || null,
          birth_date: birth_date ? new Date(birth_date) : null,
          status: status_siswa,
        },
      });

      return plainToInstance(SiswaEntity, siswa);
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new InternalServerErrorException('Gagal membuat data siswa');
    }
  }

  async update(
    sekolah_id: number,
    siswa: SiswaEntity,
    updateSiswaDto: UpdateSiswaDto,
    photoFile?: Express.Multer.File,
  ): Promise<SiswaEntity> {
    try {
      const { birth_date, photo, status_siswa, ...rest } = updateSiswaDto;
      await this.assertRelationsInSchool(sekolah_id, {
        parent_id: updateSiswaDto.parent_id,
        kelas_id: updateSiswaDto.kelas_id,
        tahun_ajaran_id: updateSiswaDto.tahun_ajaran_id,
      });
      const data: any = { ...rest };

      if (birth_date) {
        data.birth_date = new Date(birth_date);
      }

      if (status_siswa) {
        data.status = status_siswa;
      }

      if (photoFile) {
        // Delete old photo if exists
        if (siswa.photo) {
          const oldFilename = path.basename(siswa.photo);
          await this.deleteFile(oldFilename, sekolah_id);
        }

        const { filename } = await this.processAndSaveImage(
          photoFile,
          sekolah_id,
        );
        data.photo = `/public/sekolah/${sekolah_id}/siswa/${filename}`;
      } else if (photo === null) {
        if (siswa.photo) {
          const oldFilename = path.basename(siswa.photo);
          await this.deleteFile(oldFilename, sekolah_id);
        }
        data.photo = null;
      }

      const updated = await this.prisma.siswa.update({
        where: { id: siswa.id },
        data,
      });

      return plainToInstance(SiswaEntity, updated);
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new InternalServerErrorException('Gagal memperbarui data siswa');
    }
  }

  async remove(sekolah_id: number, siswa: SiswaEntity): Promise<void> {
    try {
      const [hasStudentAttendance, hasGeneralAttendance] = await Promise.all([
        this.prisma.presensiSiswa.findFirst({
          where: { sekolah_id, siswa_id: siswa.id },
          select: { id: true },
        }),
        this.prisma.presensiSiswaUmum.findFirst({
          where: { sekolah_id, siswa_id: siswa.id },
          select: { id: true },
        }),
      ]);
      if (hasStudentAttendance || hasGeneralAttendance) {
        throw new ConflictException(
          'Siswa tidak dapat dihapus karena memiliki riwayat absensi. Ubah status siswa menjadi "Keluar" atau "Lulus" sebagai gantinya.',
        );
      }
      const hasSpp = await this.prisma.sppSiswa.findFirst({
        where: { siswa_id: siswa.id },
      });

      if (hasSpp) {
        throw new ConflictException(
          'Siswa tidak dapat dihapus karena memiliki riwayat pembayaran SPP. Silakan ubah status siswa menjadi "Keluar" atau "Lulus" sebagai gantinya.',
        );
      }

      if (siswa.photo) {
        const filename = path.basename(siswa.photo);
        await this.deleteFile(filename, sekolah_id);
      }

      await this.prisma.siswa.delete({
        where: { id: siswa.id },
      });
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      throw new InternalServerErrorException('Gagal menghapus data siswa');
    }
  }

  async getOptions(sekolah_id: number) {
    try {
      return this.prisma.siswa.findMany({
        where: { sekolah_id, status: 'aktif' },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      });
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil opsi siswa');
    }
  }

  async promote(
    id: number,
    sekolah_id: number,
    data: { level: number; kelas_id?: number },
  ) {
    if (data.level > 12) {
      throw new BadRequestException('Tingkat maksimal adalah 12');
    }
    try {
      await this.assertRelationsInSchool(sekolah_id, {
        kelas_id: data.kelas_id,
      });
      return await this.prisma.siswa.update({
        where: { id, sekolah_id },
        data: {
          level: data.level,
          kelas_id: data.kelas_id,
        },
      });
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new InternalServerErrorException('Gagal memproses kenaikan kelas');
    }
  }

  private async assertRelationsInSchool(
    sekolah_id: number,
    relations: {
      parent_id?: number;
      kelas_id?: number;
      tahun_ajaran_id?: number;
    },
  ) {
    const checks: Promise<unknown>[] = [];
    if (relations.parent_id !== undefined) {
      checks.push(
        this.prisma.parent.findFirst({
          where: { id: relations.parent_id, sekolah_id },
          select: { id: true },
        }).then((item) => {
          if (!item) {
            throw new BadRequestException(
              'Orang tua/wali tidak ditemukan pada sekolah ini',
            );
          }
        }),
      );
    }
    if (relations.kelas_id !== undefined && relations.kelas_id !== null) {
      checks.push(
        this.prisma.kelas.findFirst({
          where: { id: relations.kelas_id, sekolah_id },
          select: { id: true },
        }).then((item) => {
          if (!item) {
            throw new BadRequestException(
              'Kelas tidak ditemukan pada sekolah ini',
            );
          }
        }),
      );
    }
    if (relations.tahun_ajaran_id !== undefined) {
      checks.push(
        this.prisma.tahunAjaran.findFirst({
          where: { id: relations.tahun_ajaran_id, sekolah_id },
          select: { id: true },
        }).then((item) => {
          if (!item) {
            throw new BadRequestException(
              'Tahun ajaran tidak ditemukan pada sekolah ini',
            );
          }
        }),
      );
    }
    await Promise.all(checks);
  }
}
