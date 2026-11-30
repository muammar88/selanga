import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { CreateDto } from './dto/create.dto';
import { UpdatePendaftarPpdbDto } from './dto/update.dto';

import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { plainToInstance } from 'class-transformer';
import { SekolahService } from './../sekolah.service';
import { FindAllPendaftarPPDB } from './entities/find_all_pendaftar_ppdb.entity';
import { PpdbRegistrationWindowService } from 'src/public/ppdb/ppdb-registration-window.service';

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class PendaftarPpdbService {
  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => SekolahService))
    private sekolahService: SekolahService,
    private readonly registrationWindow: PpdbRegistrationWindowService,
  ) {}

  async create(uuid: string, createDto: CreateDto) {
    try {
      const sekolah = await this.sekolahService.findOneByUUID(uuid);
      if (!sekolah) throw new NotFoundException('Sekolah tidak ditemukan');

      await this.registrationWindow.assertOpen(sekolah.id, createDto.ppdb_id);

      return await this.prisma.pendaftarPpdb.create({
        data: {
          ...createDto,
          sekolah_id: sekolah.id,
          status_lulus: 'pending',
        },
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('Gagal menambah pendaftar ppdb');
    }
  }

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
        status_lulus: 'pending',
      };

      const [pendaftarPpdbs, total] = await Promise.all([
        this.prisma.pendaftarPpdb.findMany({
          where,
          orderBy: { name: 'asc' },
          skip,
          take: Number(limit),
          include: {
            sekolah: true,
            ppdb: {
              include: {
                tahunAjaran: true,
              },
            },
          },
        }),
        this.prisma.pendaftarPpdb.count({
          where,
        }),
      ]);

      return {
        data: {
          list: plainToInstance(
            FindAllPendaftarPPDB,
            pendaftarPpdbs.map((pendaftarPpdb) => ({
              ...pendaftarPpdb,
              updated_at: pendaftarPpdb.updated_at
                ? moment(pendaftarPpdb.updated_at).format('DD MMMM YYYY HH:mm')
                : null,

              ppdb: pendaftarPpdb.ppdb
                ? {
                    ...pendaftarPpdb.ppdb,
                    start_date: pendaftarPpdb.ppdb.start_date
                      ? moment(pendaftarPpdb.ppdb.start_date).format(
                          'DD MMMM YYYY',
                        )
                      : null,
                    end_date: pendaftarPpdb.ppdb.end_date
                      ? moment(pendaftarPpdb.ppdb.end_date).format(
                          'DD MMMM YYYY',
                        )
                      : null,
                  }
                : null,
            })),
            { excludeExtraneousValues: true },
          ),
          total,
        },
      };
    } catch (error) {
      console.error(error);
      throw new InternalServerErrorException('Gagal mengambil data ppdb');
    }
  }

  async findOne(id: number, sekolah_id: number) {
    try {
      const data = await this.prisma.pendaftarPpdb.findFirst({
        where: { id, sekolah_id },
        include: {
          ppdb: true,
        },
      });

      if (!data) throw new NotFoundException('Data tidak ditemukan');

      return {
        data,
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil data pendaftar');
    }
  }

  async update(
    id: number,
    sekolah_id: number,
    updateDto: UpdatePendaftarPpdbDto,
  ) {
    try {
      await this.findOne(id, sekolah_id);

      return await this.prisma.pendaftarPpdb.update({
        where: { id },
        data: updateDto,
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal memperbarui pendaftar');
    }
  }

  async accept(id: number, sekolah_id: number) {
    try {
      await this.findOne(id, sekolah_id);

      return await this.prisma.pendaftarPpdb.update({
        where: { id },
        data: {
          status_lulus: 'lulus',
        },
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal menerima pendaftar');
    }
  }

  async remove(id: number, sekolah_id: number) {
    try {
      await this.findOne(id, sekolah_id);

      return await this.prisma.pendaftarPpdb.delete({
        where: { id, sekolah_id },
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal menghapus pendaftar');
    }
  }
}
