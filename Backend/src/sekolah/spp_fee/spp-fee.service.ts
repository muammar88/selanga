import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSppFeeDto } from './dto/create-spp-fee.dto';
import { UpdateSppFeeDto } from './dto/update-spp-fee.dto';
import { SppFee } from './entities/spp-fee.entity';
import moment from 'moment';
import 'moment/locale/id';

moment.locale('id');

@Injectable()
export class SppFeeService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: { list: SppFee[]; total: number } }> {
    try {
      const skip = (page - 1) * limit;

      const [result, total] = await Promise.all([
        this.prisma.spp.findMany({
          where: { sekolah_id },
          skip,
          take: limit,
          orderBy: { level: 'asc' },
        }),
        this.prisma.spp.count({ where: { sekolah_id } }),
      ]);

      return {
        data: {
          list: result.map((item) =>
            plainToInstance(SppFee, {
              ...item,
              updated_at: moment(item.updated_at).format('DD MMMM YYYY HH:mm'),
            }),
          ),
          total,
        },
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('Gagal mengambil data SPP fee');
    }
  }

  async findOne(id: number, sekolah_id: number): Promise<SppFee> {
    try {
      const spp = await this.prisma.spp.findFirst({
        where: { id, sekolah_id },
      });
      if (!spp) throw new NotFoundException('SPP fee tidak ditemukan');

      return plainToInstance(SppFee, {
        ...spp,
        updated_at: moment(spp.updated_at).format('DD MMMM YYYY HH:mm'),
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail SPP fee');
    }
  }

  async create(sekolah_id: number, createSppFeeDto: CreateSppFeeDto) {
    try {
      const { level, amount } = createSppFeeDto;

      const result = await this.prisma.$transaction(async (tx) => {
        // Matikan SPP fee sebelumnya
        await tx.spp.updateMany({
          where: { sekolah_id, level, active: true },
          data: { active: false },
        });

        // Buat SPP fee baru
        return tx.spp.create({
          data: { sekolah_id, level, amount: amount || 0, active: true },
        });
      });

      return plainToInstance(SppFee, {
        ...result,
        updated_at: moment(result.updated_at).format('DD MMMM YYYY HH:mm'),
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('Gagal membuat data SPP fee');
    }
  }

  async update(
    sppFee: SppFee,
    updateSppFeeDto: UpdateSppFeeDto,
  ): Promise<SppFee> {
    try {
      const { amount } = updateSppFeeDto;

      return await this.prisma.$transaction(async (tx) => {
        const updatedSpp = await tx.spp.update({
          where: { id: sppFee.id },
          data: { amount },
        });

        if (amount !== undefined) {
          // Update nominal tagihan di SppSiswa yang belum dibayar
          await tx.sppSiswa.updateMany({
            where: { spp_id: sppFee.id, paid_at: null },
            data: { amount_billed: amount },
          });
        }

        return plainToInstance(SppFee, {
          ...updatedSpp,
          updated_at: moment(updatedSpp.updated_at).format(
            'DD MMMM YYYY HH:mm',
          ),
        });
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('Gagal memperbarui data SPP fee');
    }
  }

  async remove(sppFee: SppFee): Promise<void> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Cek apakah SPP fee sudah digunakan
        const usedCount = await tx.sppSiswa.count({
          where: { spp_id: sppFee.id, paid_at: { not: null } },
        });

        if (usedCount > 0) {
          throw new BadRequestException(
            'SPP fee tidak bisa dihapus karena sudah digunakan',
          );
        }

        // Jika ada SPP fee lain dengan level yang sama, aktifkan yang paling baru
        const otherSpps = await tx.spp.findMany({
          where: {
            sekolah_id: sppFee.sekolah_id,
            level: sppFee.level,
            id: { not: sppFee.id },
          },
          orderBy: { created_at: 'desc' },
        });

        const fallbackSpp = otherSpps.length > 0 ? otherSpps[0] : null;

        // Update SPP siswa yang belum dibayar ke SPP yang baru
        if (fallbackSpp) {
          await tx.sppSiswa.updateMany({
            where: { spp_id: sppFee.id, paid_at: null },
            data: {
              spp_id: fallbackSpp.id,
              amount_billed: fallbackSpp.amount || 0,
            },
          });

          // Aktifkan SPP fee yang baru
          if (!fallbackSpp.active) {
            await tx.spp.update({
              where: { id: fallbackSpp.id },
              data: { active: true },
            });
          }
        } else {
          // Hapus SPP siswa yang belum dibayar karena tidak ada SPP lagi
          await tx.sppSiswa.deleteMany({
            where: { spp_id: sppFee.id },
          });
        }

        await tx.spp.delete({ where: { id: sppFee.id } });
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('Gagal menghapus data SPP fee');
    }
  }
}
