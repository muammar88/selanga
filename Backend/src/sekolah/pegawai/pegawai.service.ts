import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePegawaiDto } from './dto/create-pegawai.dto';
import { UpdatePegawaiDto } from './dto/update-pegawai.dto';
import { JabatanSekolahEntity, PegawaiEntity } from './entities/pegawai.entity';

import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

import * as bcrypt from 'bcrypt';

@Injectable()
export class PegawaiService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: any[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.PegawaiWhereInput = {
        sekolah_id,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' as const } },
                {
                  username: { contains: search, mode: 'insensitive' as const },
                },
                { nip: { contains: search, mode: 'insensitive' as const } },
              ],
            }
          : {}),
      };

      const [pegawais, total] = await Promise.all([
        this.prisma.pegawai.findMany({
          where,
          include: {
            jabatanSekolah: true,
          },
          orderBy: {
            created_at: 'desc',
          },
          skip,
          take: Number(limit),
        }),
        this.prisma.pegawai.count({ where }),
      ]);

      return {
        data: {
          list: pegawais.map((pegawai) => ({
            id: pegawai.id,
            uuid: pegawai.uuid,
            name: pegawai.name,
            username: pegawai.username,
            nip: pegawai.nip,
            gender: pegawai.gender,
            status_pegawai: pegawai.status_pegawai,
            status_aktif: pegawai.status_aktif,
            jabatan: plainToInstance(
              JabatanSekolahEntity,
              pegawai.jabatanSekolah,
            ),
            updated_at: pegawai.updated_at
              ? moment(pegawai.updated_at).format('DD MMMM YYYY HH:mm')
              : null,
          })),
          total,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data pegawai');
    }
  }

  async findOne(id: number, sekolah_id?: number): Promise<PegawaiEntity> {
    try {
      const pegawai = await this.prisma.pegawai.findFirst({
        where: { id, ...(sekolah_id ? { sekolah_id } : {}) },
      });

      if (!pegawai) {
        throw new NotFoundException(`Pegawai dengan ID ${id} tidak ditemukan`);
      }

      return plainToInstance(PegawaiEntity, pegawai);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail pegawai');
    }
  }

  async create(
    sekolah_id: number,
    createPegawaiDto: CreatePegawaiDto,
  ): Promise<PegawaiEntity> {
    try {
      const existing = await this.prisma.pegawai.findFirst({
        where: { username: createPegawaiDto.username },
      });

      if (existing) {
        throw new ConflictException('Username sudah digunakan');
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(createPegawaiDto.password, salt);

      const pegawai = await this.prisma.pegawai.create({
        data: {
          sekolah_id,
          name: createPegawaiDto.name,
          nip: createPegawaiDto.nip,
          jabatan_id: createPegawaiDto.jabatan_id,
          gender: createPegawaiDto.gender,
          status_pegawai: createPegawaiDto.status_pegawai,
          status_aktif: createPegawaiDto.status_aktif,
          username: createPegawaiDto.username,
          password: hashedPassword,
        },
      });

      return plainToInstance(PegawaiEntity, pegawai);
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      throw new InternalServerErrorException('Gagal membuat data pegawai');
    }
  }

  async update(
    pegawai: PegawaiEntity,
    updatePegawaiDto: UpdatePegawaiDto,
  ): Promise<PegawaiEntity> {
    try {
      const { password, username, ...rest } = updatePegawaiDto;
      const data: any = { ...rest };

      if (username && username !== pegawai.username) {
        const existing = await this.prisma.pegawai.findFirst({
          where: {
            username: updatePegawaiDto.username,
            id: { not: pegawai.id },
          },
        });

        if (existing) {
          throw new ConflictException(
            `Username '${updatePegawaiDto.username}' sudah digunakan`,
          );
        }
        data.username = updatePegawaiDto.username;
      }

      if (updatePegawaiDto.password) {
        const salt = await bcrypt.genSalt(10);
        data.password = await bcrypt.hash(updatePegawaiDto.password, salt);
      }

      const updated = await this.prisma.pegawai.update({
        where: { id: pegawai.id },
        data,
      });

      return plainToInstance(PegawaiEntity, updated);
    } catch (error) {
      if (error instanceof ConflictException) throw error;
      throw new InternalServerErrorException('Gagal memperbarui data pegawai');
    }
  }

  async remove(pegawai: PegawaiEntity): Promise<void> {
    try {
      await this.prisma.pegawai.delete({
        where: { id: pegawai.id },
      });
    } catch (error) {
      throw new InternalServerErrorException('Gagal menghapus data pegawai');
    }
  }

  async getOptions(sekolah_id: number) {
    try {
      return this.prisma.pegawai.findMany({
        where: { sekolah_id, status_aktif: 'aktif' },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      });
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil opsi pegawai');
    }
  }
}
