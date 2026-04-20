import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { plainToInstance } from 'class-transformer';
import { SekolahService } from './../sekolah.service';
import { FindAllOrangTuaWali } from './entities/find_all_orang_tua_wali';

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class OrangTuaWaliService {
  constructor(
    private prisma: PrismaService,
    // private sekolahService: SekolahService,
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

      const where: Prisma.ParentWhereInput = {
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

      const [parents, total] = await Promise.all([
        this.prisma.parent.findMany({
          where,
          orderBy: { name: 'asc' },
          skip,
          take: Number(limit),
          include: {
            sekolah: true,
            siswa: true,
          },
        }),
        this.prisma.parent.count({
          where,
        }),
      ]);

      return {
        data: {
          list: plainToInstance(
            FindAllOrangTuaWali,
            parents.map((parent) => ({
              ...parent,
              updated_at: parent.updated_at
                ? moment(parent.updated_at).format('DD MMMM YYYY HH:mm')
                : null,
            })),
            { excludeExtraneousValues: true },
          ),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil data mata pelajaran',
      );
    }
  }

  async remove(uuid: string, id: number) {
    const sekolah_id = await this.sekolahService.getSekolahId(uuid);

    const existing = await this.prisma.parent.findFirst({
      where: { id, sekolah_id },
    });

    if (!existing) {
      throw new NotFoundException(
        `Orang tua wali dengan ID ${id} tidak ditemukan`,
      );
    }

    try {
      await this.prisma.parent.delete({
        where: { id },
      });

      return {
        message: 'Orang tua wali berhasil dihapus',
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal menghapus orang tua wali');
    }
  }
}
