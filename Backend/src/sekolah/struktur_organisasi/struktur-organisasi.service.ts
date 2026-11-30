import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateStrukturOrganisasiDto } from './dto/create-struktur-organisasi.dto';
import { UpdateStrukturOrganisasiDto } from './dto/update-struktur-organisasi.dto';
import { StrukturOrganisasiEntity } from './entities/struktur-organisasi.entity';
import { toPegawaiPhotoUrl } from '../pegawai/pegawai-photo';

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class StrukturOrganisasiService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    uuid: string,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: StrukturOrganisasiEntity[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.StrukturOrganisasiWhereInput = {
        sekolah: {
          uuid,
        },
        ...(search
          ? { title: { contains: search, mode: 'insensitive' as const } }
          : {}),
      };

      const [items, total] = await Promise.all([
        this.prisma.strukturOrganisasi.findMany({
          where,
          include: {
            pegawai: {
              select: { id: true, name: true, photo: true },
            },
            parent: {
              select: { id: true, title: true },
            },
          },
          orderBy: [{ sort_order: 'asc' }],
          skip,
          take: Number(limit),
        }),
        this.prisma.strukturOrganisasi.count({ where }),
      ]);

      return {
        data: {
          list: plainToInstance(
            StrukturOrganisasiEntity,
            items.map((item) => ({
              ...item,
              pegawai: item.pegawai
                ? {
                    ...item.pegawai,
                    photo: toPegawaiPhotoUrl(
                      item.sekolah_id,
                      item.pegawai.photo,
                    ),
                  }
                : null,
              updated_at: item.updated_at
                ? moment(item.updated_at).format('DD MMMM YYYY HH:mm')
                : null,
            })),
          ),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil data struktur organisasi',
      );
    }
  }

  async findOne(
    id: number,
    sekolah_id: number,
  ): Promise<StrukturOrganisasiEntity> {
    try {
      const item = await this.prisma.strukturOrganisasi.findFirst({
        where: { id, sekolah_id },
        include: {
          pegawai: {
            select: { id: true, name: true, photo: true },
          },
          parent: {
            select: { id: true, title: true },
          },
        },
      });

      if (!item) {
        throw new NotFoundException(
          `Struktur organisasi dengan ID ${id} tidak ditemukan`,
        );
      }

      return plainToInstance(StrukturOrganisasiEntity, {
        ...item,
        pegawai: item.pegawai
          ? {
              ...item.pegawai,
              photo: toPegawaiPhotoUrl(item.sekolah_id, item.pegawai.photo),
            }
          : null,
      });
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException(
        'Gagal mengambil detail struktur organisasi',
      );
    }
  }

  async create(
    sekolah_id: number,
    createDto: CreateStrukturOrganisasiDto,
  ): Promise<StrukturOrganisasiEntity> {
    try {
      await this.assertRelatedTenant(
        sekolah_id,
        createDto.pegawai_id,
        createDto.parent_id,
      );
      const item = await this.prisma.strukturOrganisasi.create({
        data: {
          sekolah_id,
          title: createDto.title,
          pegawai_id: createDto.pegawai_id || null,
          parent_id: createDto.parent_id || null,
          sort_order: createDto.sort_order || 0,
        },
        include: {
          pegawai: {
            select: { id: true, name: true, photo: true },
          },
          parent: {
            select: { id: true, title: true },
          },
        },
      });

      return plainToInstance(StrukturOrganisasiEntity, {
        ...item,
        pegawai: item.pegawai
          ? {
              ...item.pegawai,
              photo: toPegawaiPhotoUrl(item.sekolah_id, item.pegawai.photo),
            }
          : null,
      });
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new InternalServerErrorException(
        'Gagal membuat data struktur organisasi',
      );
    }
  }

  async update(
    item: StrukturOrganisasiEntity,
    updateDto: UpdateStrukturOrganisasiDto,
  ): Promise<StrukturOrganisasiEntity> {
    try {
      await this.assertRelatedTenant(
        item.sekolah_id,
        updateDto.pegawai_id,
        updateDto.parent_id,
        item.id,
      );
      const updated = await this.prisma.strukturOrganisasi.update({
        where: { id: item.id },
        data: {
          title: updateDto.title,
          pegawai_id: updateDto.pegawai_id,
          parent_id: updateDto.parent_id,
          sort_order: updateDto.sort_order,
        },
        include: {
          pegawai: {
            select: { id: true, name: true, photo: true },
          },
          parent: {
            select: { id: true, title: true },
          },
        },
      });

      return plainToInstance(StrukturOrganisasiEntity, {
        ...updated,
        pegawai: updated.pegawai
          ? {
              ...updated.pegawai,
              photo: toPegawaiPhotoUrl(
                updated.sekolah_id,
                updated.pegawai.photo,
              ),
            }
          : null,
      });
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new InternalServerErrorException(
        'Gagal memperbarui data struktur organisasi',
      );
    }
  }

  async remove(item: StrukturOrganisasiEntity): Promise<void> {
    try {
      const childrenCount = await this.prisma.strukturOrganisasi.count({
        where: { parent_id: item.id, sekolah_id: item.sekolah_id },
      });

      if (childrenCount > 0) {
        throw new BadRequestException(
          'Data tidak dapat dihapus karena masih memiliki bawahan yang menginduk (parent)',
        );
      }

      await this.prisma.strukturOrganisasi.delete({
        where: { id: item.id },
      });
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new InternalServerErrorException(
        'Gagal menghapus data struktur organisasi',
      );
    }
  }

  async getOptions(uuid: string) {
    try {
      return this.prisma.strukturOrganisasi.findMany({
        where: { sekolah: { uuid } },
        select: { id: true, title: true },
        orderBy: [{ sort_order: 'asc' }, { title: 'asc' }],
      });
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil opsi struktur organisasi',
      );
    }
  }

  private async assertRelatedTenant(
    sekolah_id: number,
    pegawai_id?: number | null,
    parent_id?: number | null,
    currentId?: number,
  ) {
    if (pegawai_id) {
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

    if (parent_id) {
      if (parent_id === currentId) {
        throw new BadRequestException(
          'Struktur organisasi tidak dapat menjadi parent dirinya sendiri',
        );
      }
      const parent = await this.prisma.strukturOrganisasi.findFirst({
        where: { id: parent_id, sekolah_id },
        select: { id: true },
      });
      if (!parent) {
        throw new BadRequestException(
          'Parent tidak ditemukan pada sekolah ini',
        );
      }
    }
  }
}
