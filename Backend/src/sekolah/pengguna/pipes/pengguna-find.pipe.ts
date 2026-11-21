import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { PenggunaEntity } from '../entities/pengguna.entity';
import { plainToInstance } from 'class-transformer';
import { toPegawaiPhotoUrl } from '../../pegawai/pegawai-photo';

@Injectable()
export class FindPenggunaPipe implements PipeTransform {
  constructor(private readonly prisma: PrismaService) {}

  async transform(value: any): Promise<PenggunaEntity> {
    const id = parseInt(value, 10);
    if (isNaN(id)) {
      throw new NotFoundException('ID Pengguna tidak valid');
    }

    const pengguna = await this.prisma.userSekolah.findUnique({
      where: { id },
      include: {
        pegawai: {
          select: { id: true, name: true, nip: true, photo: true },
        },
        groupSekolah: {
          select: { id: true, name: true },
        },
      },
    });

    if (!pengguna) {
      throw new NotFoundException(`Pengguna dengan ID ${id} tidak ditemukan`);
    }

    return plainToInstance(PenggunaEntity, {
      ...pengguna,
      pegawai: pengguna.pegawai
        ? {
            ...pengguna.pegawai,
            photo: toPegawaiPhotoUrl(
              pengguna.sekolah_id,
              pengguna.pegawai.photo,
            ),
          }
        : null,
    });
  }
}
