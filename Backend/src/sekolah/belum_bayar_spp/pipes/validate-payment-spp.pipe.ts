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
    const sekolah_id = this.request.user?.id || this.request.user?.sekolah_id;
    const pegawai_id = this.request.user?.pegawai_id || this.request.user?.id;

    if (!sekolah_id) {
      throw new BadRequestException(
        'Akses ditolak: sekolah_id tidak ditemukan pada sesi Anda.',
      );
    }

    // 2. Validasi Eksistensi Siswa di Sekolah ini
    const siswaExists = await this.prisma.siswa.findUnique({
      where: { id: value.siswa_id },
      select: { sekolah_id: true, name: true },
    });

    if (!siswaExists) {
      throw new BadRequestException(
        `Siswa dengan ID ${value.siswa_id} tidak terdaftar di sistem.`,
      );
    }

    if (siswaExists.sekolah_id !== sekolah_id) {
      throw new BadRequestException(
        `Siswa ${siswaExists.name} bukan merupakan bagian dari sekolah Anda.`,
      );
    }

    // 3. Validasi Eksistensi Tagihan SPP
    const tagihan = await this.prisma.sppSiswa.findMany({
      where: {
        id: { in: value.spp_siswa_ids },
      },
      select: { id: true, sekolah_id: true, siswa_id: true },
    });

    if (tagihan.length !== value.spp_siswa_ids.length) {
      throw new BadRequestException(
        'Satu atau lebih ID tagihan yang Anda kirimkan tidak ditemukan di database.',
      );
    }

    const invalidTagihan = tagihan.find(
      (t) => t.sekolah_id !== sekolah_id || t.siswa_id !== value.siswa_id,
    );

    if (invalidTagihan) {
      throw new BadRequestException(
        'Terdapat tagihan yang bukan milik siswa ini atau berada di luar sekolah Anda.',
      );
    }

    // 4. Validasi Pegawai (Opsional: Kadang Admin Utama tidak ada di tabel pegawai, kita hindari crash jika dia superadmin)
    const pegawaiExists = await this.prisma.pegawai.findUnique({
      where: { id: pegawai_id },
    });

    // Jika sistem mewajibkan relasi ketat ke pegawai, kita enforce validasinya
    if (!pegawaiExists) {
      throw new BadRequestException(
        `Pegawai penerima kasir (ID: ${pegawai_id}) tidak ditemukan di database. Pastikan Anda login dengan akun Pegawai yang valid.`,
      );
    }

    return value;
  }
}
