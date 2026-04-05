import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateMataPelajaranDto } from './dto/create-mata-pelajaran.dto';
import { UpdateMataPelajaranDto } from './dto/update-mata-pelajaran.dto';

import { Subject } from './entities/mata_pelajaran';

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class MataPelajaranService {
  constructor(private prisma: PrismaService) {}

  /**
   * Resolve sekolah_id from the JWT uuid
   */
  private async getSekolahId(uuid: string): Promise<number> {
    const sekolah = await this.prisma.sekolah.findUnique({
      where: { uuid },
      select: { id: true },
    });

    if (!sekolah) {
      throw new NotFoundException('Sekolah tidak ditemukan');
    }

    return sekolah.id;
  }

  async create(uuid: string, dto: CreateMataPelajaranDto) {
    const sekolah_id = await this.getSekolahId(uuid);

    try {
      const subject = await this.prisma.subject.create({
        data: {
          sekolah_id,
          name: dto.name,
        },
      });

      return {
        message: 'Mata pelajaran berhasil ditambahkan',
        data: subject,
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal menambahkan mata pelajaran',
      );
    }
  }

  async findAll(
    uuid: string,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ) {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.SubjectWhereInput = {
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

      const [subjects, total] = await Promise.all([
        this.prisma.subject.findMany({
          where,
          orderBy: { name: 'asc' },
          skip,
          take: Number(limit),
          include: {
            sekolah: true,
          },
        }),
        this.prisma.subject.count({ where }),
      ]);

      return {
        message: 'Success',
        data: {
          list: plainToInstance(
            Subject,
            subjects.map((subject) => ({
              ...subject,
              updated_at: subject.updated_at
                ? moment(subject.updated_at).format('DD MMMM YYYY HH:mm')
                : null,
            })),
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

  // async findAll(
  //   uuid: string,
  //   search?: string,
  //   page: number = 1,
  //   limit: number = 10,
  // ) {
  //   try {
  //     // const skip = (page - 1) * limit;

  //     const where: Prisma.RoomWhereInput = {
  //       // sekolah_id,
  //       ...(search
  //         ? { name: { contains: search, mode: 'insensitive' as const } }
  //         : {}),
  //     };

  //     const subjects = await this.prisma.subject.findMany({
  //       where: { sekolah: { uuid } },
  //       orderBy: { name: 'asc' },
  //       include: {
  //         sekolah: true,
  //       },
  //     });

  //     return {
  //       message: 'Success',
  //       data: subjects,
  //     };
  //   } catch (error) {
  //     throw new InternalServerErrorException(
  //       'Gagal mengambil data mata pelajaran',
  //     );
  //   }
  // }

  async findOne(uuid: string, id: number) {
    const sekolah_id = await this.getSekolahId(uuid);

    const subject = await this.prisma.subject.findFirst({
      where: { id, sekolah_id },
    });

    if (!subject) {
      throw new NotFoundException(
        `Mata pelajaran dengan ID ${id} tidak ditemukan`,
      );
    }

    return {
      message: 'Success',
      data: subject,
    };
  }

  async update(uuid: string, id: number, dto: UpdateMataPelajaranDto) {
    const sekolah_id = await this.getSekolahId(uuid);

    // Verify the subject belongs to this sekolah
    const existing = await this.prisma.subject.findFirst({
      where: { id, sekolah_id },
    });

    if (!existing) {
      throw new NotFoundException(
        `Mata pelajaran dengan ID ${id} tidak ditemukan`,
      );
    }

    try {
      const subject = await this.prisma.subject.update({
        where: { id },
        data: {
          name: dto.name,
        },
      });

      return {
        message: 'Mata pelajaran berhasil diperbarui',
        data: subject,
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal memperbarui mata pelajaran',
      );
    }
  }

  async remove(uuid: string, id: number) {
    const sekolah_id = await this.getSekolahId(uuid);

    // Verify the subject belongs to this sekolah
    const existing = await this.prisma.subject.findFirst({
      where: { id, sekolah_id },
    });

    if (!existing) {
      throw new NotFoundException(
        `Mata pelajaran dengan ID ${id} tidak ditemukan`,
      );
    }

    try {
      await this.prisma.subject.delete({
        where: { id },
      });

      return {
        message: 'Mata pelajaran berhasil dihapus',
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal menghapus mata pelajaran');
    }
  }
}
