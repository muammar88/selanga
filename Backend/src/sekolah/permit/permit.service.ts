import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePermitDto } from './dto/create-permit.dto';
import { PermitEntity } from './entities/permit.entity';
import { toPegawaiPhotoUrl } from '../pegawai/pegawai-photo';
import {
  isPermitCalendarDateOrderValid,
  normalizePermitCalendarDate,
} from './permit-date';

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class PermitService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: any[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.PermitWhereInput = {
        sekolah_id,
        ...(search
          ? {
              OR: [
                {
                  pegawai: {
                    name: {
                      contains: search,
                      mode: 'insensitive',
                    },
                  },
                },

                {
                  pegawai: {
                    nip: {
                      contains: search,
                      mode: 'insensitive',
                    },
                  },
                },
              ],
            }
          : {}),
      };

      const [permits, total] = await Promise.all([
        this.prisma.permit.findMany({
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
        this.prisma.permit.count({ where }),
      ]);

      return {
        data: {
          list: permits.map((permit) => ({
            id: permit.id,
            pegawai: permit.pegawai
              ? {
                  id: permit.pegawai.id,
                  name: permit.pegawai.name,
                  nip: permit.pegawai.nip,
                  photo: toPegawaiPhotoUrl(sekolah_id, permit.pegawai.photo),
                  jabatan: permit.pegawai.jabatanSekolah
                    ? permit.pegawai.jabatanSekolah.name
                    : null,
                }
              : null,

            start_permit_date: moment(permit.start_permit_date).format(
              'DD MMMM YYYY',
            ),
            end_permit_date: moment(permit.end_permit_date).format(
              'DD MMMM YYYY',
            ),
            type: permit.type,
            created_at: moment(permit.created_at).format('DD MMMM YYYY HH:mm'),
            updated_at: permit.updated_at
              ? moment(permit.updated_at).format('DD MMMM YYYY HH:mm')
              : null,
          })),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data permit');
    }
  }

  async findOne(id: number, sekolah_id?: number): Promise<PermitEntity> {
    try {
      const permit = await this.prisma.permit.findFirst({
        where: { id, ...(sekolah_id ? { sekolah_id } : {}) },
      });

      if (!permit) {
        throw new NotFoundException(`Permit dengan ID ${id} tidak ditemukan`);
      }

      return plainToInstance(PermitEntity, permit);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail permit');
    }
  }

  async findDataPegawaiPermit(sekolah_id: number) {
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
          photo: toPegawaiPhotoUrl(sekolah_id, pegawai.photo),
        })),
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil data pegawai untuk permit',
      );
    }
  }

  async create(
    sekolah_id: number,
    createPermitDto: CreatePermitDto,
  ): Promise<{ error: string | null; message: string }> {
    const startPermitDate = normalizePermitCalendarDate(
      createPermitDto?.start_permit_date,
    );
    const endPermitDate = normalizePermitCalendarDate(
      createPermitDto?.end_permit_date,
    );

    if (!startPermitDate) {
      throw new BadRequestException('Tanggal mulai izin tidak valid');
    }
    if (!endPermitDate) {
      throw new BadRequestException('Tanggal selesai izin tidak valid');
    }
    if (!isPermitCalendarDateOrderValid(startPermitDate, endPermitDate)) {
      throw new BadRequestException(
        'Tanggal mulai izin tidak boleh setelah tanggal selesai izin',
      );
    }

    try {
      await this.prisma.$transaction(
        async (tx) => {
          const lockedPegawai = await tx.$queryRaw<Array<{ id: number }>>(
            Prisma.sql`
              SELECT "id"
              FROM "Pegawai"
              WHERE "id" = ${createPermitDto.pegawai_id}
                AND "sekolah_id" = ${sekolah_id}
              FOR UPDATE
            `,
          );

          if (lockedPegawai.length === 0) {
            throw new NotFoundException('Pegawai tidak ditemukan');
          }

          const overlappingPermit = await tx.permit.findFirst({
            where: {
              sekolah_id,
              pegawai_id: createPermitDto.pegawai_id,
              start_permit_date: {
                lte: endPermitDate,
              },
              end_permit_date: {
                gte: startPermitDate,
              },
            },
          });

          if (overlappingPermit) {
            throw new ConflictException(
              'Periode izin bertumpang tindih dengan izin pegawai yang sudah tercatat',
            );
          }

          await tx.permit.create({
            data: {
              sekolah_id,
              pegawai_id: createPermitDto.pegawai_id,
              start_permit_date: startPermitDate,
              end_permit_date: endPermitDate,
              type: createPermitDto.type,
            },
          });
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
        },
      );
      return { error: null, message: 'Success' };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('Gagal menyimpan permit');
    }
  }

  async remove(permit_id: number): Promise<void> {
    try {
      await this.prisma.permit.delete({
        where: { id: permit_id },
      });
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      throw new InternalServerErrorException('Gagal menghapus permit');
    }
  }
}
