import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  Inject,
  forwardRef,
} from '@nestjs/common';

import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { SekolahService } from './../sekolah.service';
import { plainToInstance } from 'class-transformer';
import { FindAllPPDB } from './entities/find_all_ppdb.entity';
import { FindOne } from './entities/find_one.entity';
import { UpdateDto } from './dto/update.dto';

import moment from 'moment';
moment.locale('id');

import * as fs from 'fs';
import * as path from 'path';

import { CreateDto } from './dto/create.dto';
import { PpdbStorageService } from 'src/public/ppdb/ppdb-storage.service';
import {
  formatPpdbDatabaseDate,
  parsePpdbCalendarDate,
} from 'src/common/ppdb/ppdb-calendar-date';

@Injectable()
export class PpdbService {
  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => SekolahService))
    private sekolahService: SekolahService,
    private readonly ppdbStorageService: PpdbStorageService,
  ) {}

  async findAll(
    uuid: string,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: any[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.PpdbWhereInput = {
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
      };

      const [ppdbs, total] = await Promise.all([
        this.prisma.ppdb.findMany({
          where,
          orderBy: { name: 'desc' },
          skip,
          take: Number(limit),
          include: {
            sekolah: true,
            tahunAjaran: true,
          },
        }),
        this.prisma.ppdb.count({
          where,
        }),
      ]);

      return {
        data: {
          list: plainToInstance(
            FindAllPPDB,
            ppdbs.map((ppdb) => ({
              ...ppdb,
              start_date: ppdb.start_date
                ? moment(ppdb.start_date).format('DD MMMM YYYY')
                : null,
              end_date: ppdb.end_date
                ? moment(ppdb.end_date).format('DD MMMM YYYY')
                : null,
              updated_at: ppdb.updated_at
                ? moment(ppdb.updated_at).format('DD MMMM YYYY HH:mm')
                : null,
            })),
            { excludeExtraneousValues: true },
          ),
          total,
        },
      };
    } catch {
      throw new InternalServerErrorException('Gagal mengambil data ppdb');
    }
  }

  async findOne(uuid: string, id: number): Promise<{ data: FindOne }> {
    try {
      const sekolah_id = await this.sekolahService.getSekolahId(uuid);

      const ppdbs = await this.prisma.ppdb.findFirst({
        where: { id, sekolah_id },
        include: {
          ppdbAlur: {
            orderBy: { num: 'asc' },
          },
          ppdbSyaratUmum: {
            orderBy: { id: 'asc' },
          },
        },
      });

      if (!ppdbs) {
        throw new NotFoundException(`Ppdb dengan ID ${id} tidak ditemukan`);
      }

      return {
        data: plainToInstance(FindOne, ppdbs as any, {
          excludeExtraneousValues: true,
        }),
      };
    } catch {
      throw new InternalServerErrorException('Gagal mengambil detail PPDB');
    }
  }

  async create(uuid: string, dto: CreateDto): Promise<{ success: boolean }> {
    const schedule = this.validateSchedule(dto.start_date, dto.end_date);
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);

    try {
      await this.prisma.$transaction([
        this.prisma.ppdb.updateMany({
          where: { sekolah_id },
          data: { active: false },
        }),
        this.prisma.ppdb.create({
          data: {
            sekolah_id,
            name: dto.name,
            description: dto.description,
            jadwal_note: dto.jadwal_note,
            whatsapp: dto.whatsapp,
            tahun_ajaran_id: dto.tahun_ajaran_id,
            start_date: schedule.startDate,
            end_date: schedule.endDate,
            active: true,
            ...(dto.alur &&
              dto.alur.length > 0 && {
                ppdbAlur: {
                  create: dto.alur.map((a) => ({
                    num: a.num,
                    icon: a.icon,
                    title: a.title,
                    description: a.description,
                    status: a.status,
                  })),
                },
              }),
          },
        }),
      ]);

      return { success: true };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      console.error(error);
      throw new InternalServerErrorException('Gagal menambahkan data PPDB');
    }
  }

  async activate(uuid: string, id: number): Promise<{ success: boolean }> {
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);

    try {
      const existing = await this.prisma.ppdb.findFirst({
        where: { id, sekolah_id },
      });

      if (!existing) {
        throw new NotFoundException('PPDB ID tidak ditemukan');
      }

      await this.prisma.$transaction([
        this.prisma.ppdb.updateMany({
          where: { sekolah_id },
          data: { active: false },
        }),
        this.prisma.ppdb.update({
          where: {
            id,
          },
          data: {
            active: true,
          },
        }),
      ]);

      return { success: true };
    } catch {
      throw new NotFoundException(
        `Tahun Ajaran dengan ID ${id} tidak ditemukan2`,
      );
    }
  }

  async deactivate(uuid: string, id: number): Promise<{ success: boolean }> {
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);

    const existing = await this.prisma.ppdb.findFirst({
      where: { id, sekolah_id },
    });

    if (!existing) {
      throw new NotFoundException('PPDB tidak ditemukan');
    }

    if (!existing.active) {
      throw new BadRequestException('PPDB ini sudah dalam keadaan tidak aktif');
    }

    try {
      await this.prisma.ppdb.update({
        where: { id },
        data: { active: false },
      });

      return { success: true };
    } catch {
      throw new InternalServerErrorException('Gagal menonaktifkan PPDB');
    }
  }

  async findOneTahunAjaran(uuid: string, id: number) {
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);

    try {
      const tahunAjaran = await this.prisma.tahunAjaran.findFirst({
        where: { id, sekolah_id },
      });

      if (!tahunAjaran) {
        throw new NotFoundException(
          `Tahun Ajaran dengan ID ${id} tidak ditemukan1`,
        );
      }

      return tahunAjaran;
    } catch {
      throw new NotFoundException(
        `Tahun Ajaran dengan ID ${id} tidak ditemukan2`,
      );
    }
  }

  async update(
    id: number,
    uuid: string,
    dto: UpdateDto,
  ): Promise<{ success: boolean }> {
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);
    try {
      const existing = await this.prisma.ppdb.findFirst({
        where: { id, sekolah_id },
      });

      if (!existing) {
        throw new NotFoundException('PPDB tidak ditemukan');
      }

      const schedule = this.validateSchedule(
        dto.start_date ?? formatPpdbDatabaseDate(existing.start_date),
        dto.end_date ?? formatPpdbDatabaseDate(existing.end_date),
      );
      const shouldReplaceAlur = dto.alur !== undefined;
      const alur = dto.alur?.map((item) => ({
        num: item.num,
        icon: item.icon,
        title: item.title,
        description: item.description,
        status: item.status,
      }));

      await this.prisma.$transaction([
        ...(shouldReplaceAlur
          ? [
              this.prisma.ppdbAlur.deleteMany({
                where: { ppdb_id: id },
              }),
            ]
          : []),
        this.prisma.ppdb.update({
          where: {
            id,
          },
          data: {
            name: dto.name,
            description: dto.description,
            jadwal_note: dto.jadwal_note,
            whatsapp: dto.whatsapp,
            tahun_ajaran_id: dto.tahun_ajaran_id,
            ...(dto.start_date !== undefined && {
              start_date: schedule.startDate,
            }),
            ...(dto.end_date !== undefined && {
              end_date: schedule.endDate,
            }),
            ...(shouldReplaceAlur && {
              ppdbAlur: {
                create: alur,
              },
            }),
          },
        }),
      ]);

      return { success: true };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('Gagal memperbarui data ppdb');
    }
  }

  private validateSchedule(startValue: unknown, endValue: unknown) {
    const startDate = parsePpdbCalendarDate(startValue);
    const endDate = parsePpdbCalendarDate(endValue);

    if (!startDate || !endDate) {
      throw new BadRequestException(
        'Tanggal mulai atau akhir PPDB tidak valid.',
      );
    }

    if (startDate > endDate) {
      throw new BadRequestException(
        'Tanggal mulai PPDB tidak boleh setelah tanggal selesai.',
      );
    }

    return { startDate, endDate };
  }

  async updateAlurStatus(uuid: string, ppdb_id: number, alur_id: number) {
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);

    const existingPpdb = await this.prisma.ppdb.findFirst({
      where: { id: ppdb_id, sekolah_id },
    });

    if (!existingPpdb) {
      throw new NotFoundException('PPDB tidak ditemukan');
    }

    const targetAlur = await this.prisma.ppdbAlur.findFirst({
      where: { id: alur_id, ppdb_id },
    });

    if (!targetAlur) {
      throw new NotFoundException('Alur Pendaftaran tidak ditemukan');
    }

    try {
      await this.prisma.$transaction([
        // Update previous steps to 'done'
        this.prisma.ppdbAlur.updateMany({
          where: { ppdb_id, num: { lt: targetAlur.num } },
          data: { status: 'done' },
        }),
        // Update target step to 'active'
        this.prisma.ppdbAlur.updateMany({
          where: { ppdb_id, num: targetAlur.num },
          data: { status: 'active' },
        }),
        // Update next steps to 'process'
        this.prisma.ppdbAlur.updateMany({
          where: { ppdb_id, num: { gt: targetAlur.num } },
          data: { status: 'process' },
        }),
      ]);

      return {
        success: true,
        message: 'Status alur pendaftaran berhasil diperbarui',
      };
    } catch {
      throw new InternalServerErrorException('Gagal memperbarui status alur');
    }
  }

  async updateSyaratUmum(
    uuid: string,
    id: number,
    dto: { descriptions: string[] },
  ) {
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);

    const existing = await this.prisma.ppdb.findFirst({
      where: { id, sekolah_id },
    });

    if (!existing) {
      throw new NotFoundException(`Ppdb dengan ID ${id} tidak ditemukan`);
    }

    try {
      await this.prisma.$transaction(async (prisma) => {
        // Delete all existing SyaratUmum for this PPDB
        await prisma.ppdbSyaratUmum.deleteMany({
          where: { ppdb_id: id },
        });

        // Create new SyaratUmum from descriptions
        if (dto.descriptions && dto.descriptions.length > 0) {
          await prisma.ppdbSyaratUmum.createMany({
            data: dto.descriptions.map((desc) => ({
              ppdb_id: id,
              description: desc,
            })),
          });
        }
      });

      return { success: true, message: 'Syarat Umum berhasil diperbarui' };
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal memperbarui Syarat Umum');
    }
  }

  async remove(uuid: string, id: number) {
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);

    const existing = await this.prisma.ppdb.findFirst({
      where: { id, sekolah_id },
    });

    if (!existing) {
      throw new NotFoundException(`Ppdb dengan ID ${id} tidak ditemukan`);
    }

    try {
      await this.prisma.ppdb.delete({
        where: { id },
      });

      return {
        message: 'Ppdb berhasil dihapus',
      };
    } catch {
      throw new InternalServerErrorException('Gagal menghapus Ppdb');
    }
  }

  async uploadSyaratPdf(uuid: string, id: number, file: Express.Multer.File) {
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);

    const existing = await this.prisma.ppdb.findFirst({
      where: { id, sekolah_id },
    });

    if (!existing) {
      throw new NotFoundException(`Ppdb dengan ID ${id} tidak ditemukan`);
    }

    try {
      const uploadDir = path.join(
        process.cwd(),
        'uploads',
        'sekolah',
        sekolah_id.toString(),
        'syarat',
      );
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      // Delete existing pdf if any
      if (existing.syarat_pdf) {
        const oldFilePath = path.join(
          process.cwd(),
          'uploads',
          existing.syarat_pdf.replace('/public/', ''),
        );
        if (fs.existsSync(oldFilePath)) {
          await fs.promises.unlink(oldFilePath);
        }
      }

      const ext = path.extname(file.originalname) || '.pdf';
      const filename = `syarat-${Date.now()}${ext}`;
      const filePath = path.join(uploadDir, filename);

      await fs.promises.writeFile(filePath, file.buffer);
      const fileUrl = `/public/sekolah/${sekolah_id}/syarat/${filename}`;

      await this.prisma.ppdb.update({
        where: { id },
        data: { syarat_pdf: fileUrl },
      });

      return {
        success: true,
        message: 'File PDF persyaratan berhasil diunggah',
        data: {
          syarat_pdf: fileUrl,
        },
      };
    } catch (error) {
      console.error('Error uploading PDF:', error);
      throw new InternalServerErrorException('Gagal mengunggah file PDF');
    }
  }

  async downloadPendaftarFile(
    uuid: string,
    ppdbId: number,
    pendaftarId: number,
    filename: string,
  ) {
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);
    const pendaftar = await this.prisma.pendaftarPpdb.findFirst({
      where: {
        id: pendaftarId,
        ppdb_id: ppdbId,
        sekolah_id,
      },
      select: {
        files: true,
      },
    });

    if (!pendaftar) {
      throw new NotFoundException('Berkas pendaftar tidak ditemukan.');
    }

    return this.ppdbStorageService.readRegisteredFile(
      filename,
      pendaftar.files,
    );
  }
}
