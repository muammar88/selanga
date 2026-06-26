import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePresensiDto } from './dto/create-presensi.dto';
import { PresensiEntity } from './entities/presensi.entity';
import { plainToInstance } from 'class-transformer';
import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class PresensiService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    date_start?: string,
    date_end?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: any[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const parsedDateStart = date_start ? new Date(date_start) : undefined;
      const parsedDateEnd = date_end ? new Date(date_end) : undefined;
      const validDateStart =
        parsedDateStart && !Number.isNaN(parsedDateStart.getTime())
          ? parsedDateStart
          : undefined;
      const validDateEnd =
        parsedDateEnd && !Number.isNaN(parsedDateEnd.getTime())
          ? parsedDateEnd
          : undefined;

      const hasDateFilter = validDateStart || validDateEnd;
      const dateFilter = hasDateFilter
        ? {
            presensi_date: {
              gte: validDateStart ?? today,
              lte: validDateEnd ?? today,
            },
          }
        : {};

      const where: Prisma.PresensiWhereInput = {
        sekolah_id,
        ...dateFilter,
      };

      const [presensis, total] = await Promise.all([
        this.prisma.presensi.findMany({
          where,
          include: {
            pegawai: {
              include: {
                jabatanSekolah: true,
              },
            },
          },
          orderBy: {
            created_at: 'desc',
          },
          skip,
          take: Number(limit),
        }),
        this.prisma.presensi.count({ where }),
      ]);

      return {
        data: {
          list: presensis.map((presensi) => ({
            id: presensi.id,
            pegawai: presensi.pegawai
              ? {
                  id: presensi.pegawai.id,
                  name: presensi.pegawai.name,
                  nip: presensi.pegawai.nip,
                  jabatan: presensi.pegawai.jabatanSekolah
                    ? presensi.pegawai.jabatanSekolah.name
                    : null,
                }
              : null,
            check_in_time: presensi.check_in_time
              ? moment(presensi.check_in_time).format('DD MMMM YYYY HH:mm')
              : null,
            check_out_time: presensi.check_out_time
              ? moment(presensi.check_out_time).format('DD MMMM YYYY HH:mm')
              : null,
            date_presensi: moment(presensi.presensi_date).format(
              'DD MMMM YYYY',
            ),
            created_at: moment(presensi.created_at).format(
              'DD MMMM YYYY HH:mm',
            ),
            updated_at: presensi.updated_at
              ? moment(presensi.updated_at).format('DD MMMM YYYY HH:mm')
              : null,
          })),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data permit');
    }
  }

  async findOne(id: number, sekolah_id?: number): Promise<PresensiEntity> {
    try {
      const permit = await this.prisma.presensi.findFirst({
        where: { id, ...(sekolah_id ? { sekolah_id } : {}) },
      });

      if (!permit) {
        throw new NotFoundException(`Presensi dengan ID ${id} tidak ditemukan`);
      }

      return plainToInstance(PresensiEntity, permit);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail permit');
    }
  }

  async findDataPegawai(sekolah_id: number) {
    try {
      const pegawais = await this.prisma.pegawai.findMany({
        where: {
          sekolah_id,
        },
        orderBy: {
          created_at: 'desc',
        },
      });

      return {
        data: pegawais.map((pegawai) => ({
          id: pegawai.id,
          name: pegawai.name + (pegawai.nip ? ` (NIP: ${pegawai.nip})` : ''),
        })),
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil data pegawai untuk permit',
      );
    }
  }

  async findOnePegawai(pegawai_id: number) {
    try {
      return await this.prisma.pegawai.findFirst({
        where: {
          id: Number(pegawai_id),
        },
      });
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      throw new InternalServerErrorException(
        'Gagal mendapatkan data pegawai untuk permit',
      );
    }
  }

  async isAlreadyPresensi(pegawai_id: number, date_presensi: string) {
    const start = new Date(`${date_presensi}T00:00:00`);
    const end = new Date(`${date_presensi}T23:59:59`);

    const data = await this.prisma.presensi.findFirst({
      where: {
        pegawai_id: pegawai_id,
        presensi_date: {
          gte: start,
          lte: end,
        },
      },
    });

    return !!data;
  }

  async create(
    sekolah_id: number,
    createPresensiDto: CreatePresensiDto,
  ): Promise<{ error: string | null; message: string }> {
    try {
      const checkIn = new Date(
        `${createPresensiDto.date_presensi}T${createPresensiDto.check_in_time}:00`,
      );

      const checkOut = new Date(
        `${createPresensiDto.date_presensi}T${createPresensiDto.check_out_time}:00`,
      );

      await this.prisma.presensi.create({
        data: {
          sekolah_id,
          pegawai_id: createPresensiDto.pegawai_id,
          presensi_date: new Date(createPresensiDto.date_presensi),
          check_in_time: checkIn,
          check_out_time: checkOut,
        },
      });
      return { error: null, message: 'Success' };
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      throw new InternalServerErrorException('Gagal membuat menyimpan permit');
    }
  }

  async remove(presensi_id: number): Promise<void> {
    try {
      await this.prisma.presensi.delete({
        where: { id: presensi_id },
      });
    } catch (error) {      if (error instanceof ConflictException) throw error;
      throw new InternalServerErrorException('Gagal menghapus presensi');
    }
  }
}
