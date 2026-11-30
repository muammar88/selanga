import {
  BadRequestException,
  Injectable,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePenggunaDto } from './dto/create-pengguna.dto';
import { UpdatePenggunaDto } from './dto/update-pengguna.dto';
import { PenggunaEntity } from './entities/pengguna.entity';
import { toPegawaiPhotoUrl } from '../pegawai/pegawai-photo';

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class PenggunaService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: PenggunaEntity[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.UserSekolahWhereInput = {
        sekolah_id,
        ...(search
          ? {
              pegawai: {
                name: { contains: search, mode: 'insensitive' as const },
              },
            }
          : {}),
      };

      const [users, total] = await Promise.all([
        this.prisma.userSekolah.findMany({
          where,
          include: {
            pegawai: {
              select: { id: true, name: true, nip: true, photo: true },
            },
            groupSekolah: { select: { id: true, name: true } },
          },
          orderBy: {
            created_at: 'desc',
          },
          skip,
          take: Number(limit),
        }),
        this.prisma.userSekolah.count({ where }),
      ]);

      return {
        data: {
          list: plainToInstance(
            PenggunaEntity,
            users.map((user) => ({
              ...user,
              pegawai: user.pegawai
                ? {
                    ...user.pegawai,
                    photo: toPegawaiPhotoUrl(sekolah_id, user.pegawai.photo),
                  }
                : null,
              updated_at: user.updated_at
                ? moment(user.updated_at).format('DD MMMM YYYY HH:mm')
                : null,
            })),
          ),
          total,
        },
      };
    } catch (error) {
      console.error('Error at findAll pengguna:', error);
      throw new InternalServerErrorException('Gagal mengambil data pengguna');
    }
  }

  async findOne(id: number, sekolah_id: number): Promise<PenggunaEntity> {
    try {
      const user = await this.prisma.userSekolah.findFirst({
        where: { id, sekolah_id },
        include: {
          pegawai: {
            select: { id: true, name: true, nip: true, photo: true },
          },
          groupSekolah: { select: { id: true, name: true } },
        },
      });

      if (!user) {
        throw new NotFoundException(`Pengguna dengan ID ${id} tidak ditemukan`);
      }

      return plainToInstance(PenggunaEntity, {
        ...user,
        pegawai: user.pegawai
          ? {
              ...user.pegawai,
              photo: toPegawaiPhotoUrl(user.sekolah_id, user.pegawai.photo),
            }
          : null,
      });
    } catch (error) {
      console.error('Error at findOne pengguna:', error);
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail pengguna');
    }
  }

  async create(
    sekolah_id: number,
    dto: CreatePenggunaDto,
  ): Promise<PenggunaEntity> {
    try {
      await this.assertRelatedTenant(
        sekolah_id,
        dto.pegawai_id,
        dto.group_id,
      );
      const existing = await this.prisma.userSekolah.findFirst({
        where: { sekolah_id, pegawai_id: dto.pegawai_id },
      });

      if (existing) {
        throw new ConflictException(
          'Pegawai ini sudah terdaftar sebagai pengguna',
        );
      }

      const data = await this.prisma.userSekolah.create({
        data: {
          sekolah_id,
          pegawai_id: dto.pegawai_id,
          group_id: dto.group_id,
          access: dto.access
            ? (dto.access as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        },
        include: {
          pegawai: {
            select: { id: true, name: true, nip: true, photo: true },
          },
          groupSekolah: { select: { id: true, name: true } },
        },
      });

      return plainToInstance(PenggunaEntity, {
        ...data,
        pegawai: data.pegawai
          ? {
              ...data.pegawai,
              photo: toPegawaiPhotoUrl(sekolah_id, data.pegawai.photo),
            }
          : null,
      });
    } catch (error) {
      console.error('Error at create pengguna:', error);
      if (
        error instanceof ConflictException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Gagal membuat data pengguna');
    }
  }

  async update(
    pengguna: PenggunaEntity,
    dto: UpdatePenggunaDto,
  ): Promise<PenggunaEntity> {
    try {
      await this.assertRelatedTenant(
        pengguna.sekolah_id,
        dto.pegawai_id,
        dto.group_id,
      );
      if (dto.pegawai_id && dto.pegawai_id !== pengguna.pegawai_id) {
        const existing = await this.prisma.userSekolah.findFirst({
          where: {
            sekolah_id: pengguna.sekolah_id,
            pegawai_id: dto.pegawai_id,
          },
        });
        if (existing) {
          throw new ConflictException(
            'Pegawai ini sudah terdaftar sebagai pengguna',
          );
        }
      }

      const updateData: Prisma.UserSekolahUpdateInput = {};
      if (dto.pegawai_id !== undefined)
        updateData.pegawai = { connect: { id: dto.pegawai_id } };
      if (dto.group_id !== undefined)
        updateData.groupSekolah = { connect: { id: dto.group_id } };
      if (dto.access !== undefined)
        updateData.access = dto.access as Prisma.InputJsonValue;

      const updated = await this.prisma.userSekolah.update({
        where: { id: pengguna.id },
        data: updateData,
        include: {
          pegawai: {
            select: { id: true, name: true, nip: true, photo: true },
          },
          groupSekolah: { select: { id: true, name: true } },
        },
      });

      return plainToInstance(PenggunaEntity, {
        ...updated,
        pegawai: updated.pegawai
          ? {
              ...updated.pegawai,
              photo: toPegawaiPhotoUrl(
                pengguna.sekolah_id,
                updated.pegawai.photo,
              ),
            }
          : null,
      });
    } catch (error) {
      console.error('Error at update pengguna:', error);
      if (
        error instanceof ConflictException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Gagal memperbarui data pengguna');
    }
  }

  async remove(pengguna: PenggunaEntity): Promise<void> {
    try {
      await this.prisma.userSekolah.delete({
        where: { id: pengguna.id },
      });
    } catch (error) {
      console.error('Error at remove pengguna:', error);
      throw new InternalServerErrorException('Gagal menghapus data pengguna');
    }
  }

  private async assertRelatedTenant(
    sekolah_id: number,
    pegawai_id?: number,
    group_id?: number,
  ) {
    if (pegawai_id !== undefined) {
      const pegawai = await this.prisma.pegawai.findFirst({
        where: { id: pegawai_id, sekolah_id },
        select: { id: true },
      });
      if (!pegawai) {
        throw new BadRequestException(
          'Pegawai tidak ditemukan pada sekolah ini',
        );
      }
    }

    if (group_id !== undefined) {
      const group = await this.prisma.groupSekolah.findFirst({
        where: { id: group_id, sekolah_id },
        select: { id: true },
      });
      if (!group) {
        throw new BadRequestException('Grup tidak ditemukan pada sekolah ini');
      }
    }
  }
}
