import {
  ArgumentMetadata,
  BadRequestException,
  Inject,
  Injectable,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePaymentSppDto } from '../dto/create.dto';

@Injectable({ scope: Scope.REQUEST })
export class ValidatePaymentSppPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private readonly request: any,
    private readonly prisma: PrismaService,
  ) {}

  async transform(value: CreatePaymentSppDto, metadata: ArgumentMetadata) {
    // Hanya validasi untuk tipe body
    if (metadata.type !== 'body') return value;

    // 1. Dapatkan sekolah_id dan pegawai_id dari konteks request (dari token auth)
    const user = this.request.user;
    const sekolah_id = user?.sekolah_id;
    let pegawai_id = user?.role === 'pegawai' ? user.id : undefined;

    if (!sekolah_id) {
      throw new BadRequestException(
        'Akses ditolak: sekolah_id tidak ditemukan pada sesi Anda.',
      );
    }
    if (user?.role === 'admin') {
      const firstPegawai = await this.prisma.pegawai.findFirst({
        where: { sekolah_id },
        select: { id: true },
      });
      if (!firstPegawai) {
        throw new BadRequestException(
          'Sekolah Anda belum memiliki akun pegawai. Transaksi dibatalkan.',
        );
      }
      pegawai_id = firstPegawai.id;
    }
    if (!pegawai_id) {
      throw new BadRequestException(
        'Sesi tidak memiliki pegawai kasir yang valid.',
      );
    }

    // 2. Validasi Eksistensi Siswa di Sekolah ini
    const siswaExists = await this.prisma.siswa.findFirst({
      where: { id: value.siswa_id, sekolah_id },
      select: { sekolah_id: true, name: true },
    });

    if (!siswaExists) {
      throw new BadRequestException(
        `Siswa dengan ID ${value.siswa_id} tidak terdaftar di sistem.`,
      );
    }

    // 3. Validasi Eksistensi Tagihan SPP
    const tagihan = await this.prisma.sppSiswa.findMany({
      where: {
        id: { in: value.spp_siswa_ids },
        sekolah_id,
        siswa_id: value.siswa_id,
      },
      select: { id: true, sekolah_id: true, siswa_id: true },
    });

    if (tagihan.length !== value.spp_siswa_ids.length) {
      throw new BadRequestException(
        'Satu atau lebih ID tagihan yang Anda kirimkan tidak ditemukan di database.',
      );
    }

    // 4. Validasi Pegawai (Opsional: Kadang Admin Utama tidak ada di tabel pegawai, kita hindari crash jika dia superadmin)
    const pegawaiExists = pegawai_id
      ? await this.prisma.pegawai.findFirst({
          where: { id: pegawai_id, sekolah_id },
        })
      : null;

    // Jika sistem mewajibkan relasi ketat ke pegawai, kita enforce validasinya
    if (!pegawaiExists) {
      throw new BadRequestException(
        'Pegawai penerima kasir tidak ditemukan pada sekolah ini.',
      );
    }

    return value;
  }
}
