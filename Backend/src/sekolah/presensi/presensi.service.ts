import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
// import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
// import { CreatePermitDto } from './dto/create-permit.dto';
// import { UpdatePegawaiDto } from './dto/update-pegawai.dto';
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

  // async findDataPegawaiPermit(sekolah_id: number) {
  //   try {
  //     const today = new Date();

  //     const pegawais = await this.prisma.pegawai.findMany({
  //       where: {
  //         sekolah_id,
  //         NOT: {
  //           permit: {
  //             some: {
  //               start_permit_date: {
  //                 lte: today,
  //               },
  //               end_permit_date: {
  //                 gte: today,
  //               },
  //             },
  //           },
  //         },
  //       },
  //       orderBy: {
  //         created_at: 'desc',
  //       },
  //     });

  //     return {
  //       data: pegawais.map((pegawai) => ({
  //         id: pegawai.id,
  //         name: pegawai.name + (pegawai.nip ? ` (NIP: ${pegawai.nip})` : ''),
  //       })),
  //     };
  //   } catch (error) {
  //     if (error instanceof NotFoundException) throw error;
  //     throw new InternalServerErrorException(
  //       'Gagal mengambil data pegawai untuk permit',
  //     );
  //   }
  // }

  // async findPegawaiNotPermit(pegawai_id: number) {
  //   const today = new Date();
  //   try {
  //     return await this.prisma.pegawai.findFirst({
  //       where: {
  //         id: Number(pegawai_id),
  //         NOT: {
  //           permit: {
  //             some: {
  //               start_permit_date: {
  //                 lte: today,
  //               },
  //               end_permit_date: {
  //                 gte: today,
  //               },
  //             },
  //           },
  //         },
  //       },
  //     });
  //   } catch (error) {
  //     if (error instanceof ConflictException) throw error;
  //     throw new InternalServerErrorException(
  //       'Gagal mendapatkan data pegawai untuk permit',
  //     );
  //   }
  // }

  // async create(
  //   sekolah_id: number,
  //   createPermitDto: CreatePermitDto,
  // ): Promise<{ error: string | null; message: string }> {
  //   try {
  //     await this.prisma.permit.create({
  //       data: {
  //         sekolah_id,
  //         pegawai_id: createPermitDto.pegawai_id,
  //         start_permit_date: createPermitDto.start_permit_date,
  //         end_permit_date: createPermitDto.end_permit_date,
  //         type: createPermitDto.type,
  //       },
  //     });
  //     return { error: null, message: 'Success' };
  //   } catch (error) {
  //     if (error instanceof ConflictException) throw error;
  //     throw new InternalServerErrorException('Gagal membuat menyimpan permit');
  //   }
  // }

  async remove(presensi_id: number): Promise<void> {
    try {
      await this.prisma.presensi.delete({
        where: { id: presensi_id },
      });
    } catch (error) {
      console.log('Error deleting presensi:-------');
      console.log(error);
      console.log('Error deleting presensi:-------');
      if (error instanceof ConflictException) throw error;
      throw new InternalServerErrorException('Gagal menghapus presensi');
    }
  }
}
