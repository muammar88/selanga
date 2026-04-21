import {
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

import { CreateDto } from './dto/create.dto';

@Injectable()
export class PpdbService {
  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => SekolahService))
    private sekolahService: SekolahService,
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
            tahun_ajaran_id: dto.tahun_ajaran_id,
            start_date: new Date(dto.start_date),
            end_date: new Date(dto.end_date),
            active: true,
          },
        }),
      ]);

      return { success: true };
    } catch (error) {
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

      await this.prisma.ppdb.update({
        where: {
          id,
        },
        data: {
          name: dto.name,
          description: dto.description,
          tahun_ajaran_id: dto.tahun_ajaran_id,
          ...(dto.start_date && { start_date: new Date(dto.start_date) }),
          ...(dto.end_date && { end_date: new Date(dto.end_date) }),
        },
      });

      return { success: true };
    } catch {
      throw new InternalServerErrorException('Gagal memperbarui data ppdb');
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
}
