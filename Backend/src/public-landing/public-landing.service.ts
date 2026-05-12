import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class PublicLandingService {
  constructor(private prisma: PrismaService) {}

  async getLandingDataByUuid(uuid: string) {
    const sekolah = await this.prisma.sekolah.findUnique({
      where: { uuid },
      include: {
        site: true,
      },
    });

    if (!sekolah) {
      throw new NotFoundException('Data Sekolah tidak ditemukan');
    }

    const sekolahId = sekolah.id;

    // 1. Fetch Statistik
    const totalSiswa = await this.prisma.siswa.count({
      where: { sekolah_id: sekolahId, status: 'aktif' },
    });

    // Hanya hitung pegawai yang aktif (tanpa filter status PNS/Honorer, pokoknya yang masih aktif)
    const totalPegawai = await this.prisma.pegawai.count({
      where: { sekolah_id: sekolahId, status_aktif: 'aktif' },
    });

    // Asumsi: prestasi dan ekstrakurikuler disimpan di meta (sesuai arahan bos)
    const meta: any = sekolah.meta || {};
    const prestasi = meta.prestasi || [];
    const ekstrakurikuler = meta.ekstrakurikuler || [];

    const totalPrestasi = prestasi.length;
    const totalEkskul = ekstrakurikuler.length;

    // 2. Fetch Berita (Published) - Ambil 4 berita terbaru
    const berita = await this.prisma.berita.findMany({
      where: { sekolah_id: sekolahId, status: 'PUBLISHED' },
      orderBy: { published_at: 'desc' },
      take: 4,
      select: {
        id: true,
        title: true,
        slug: true,
        content: true,
        thumbnail: true,
        published_at: true,
        author: true,
        views: true,
        berita_tags: {
          take: 4,
          select: {
            tag: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    const beritaWithUrl = berita.map((b) => {
      return {
        ...b,
        thumbnail_url: b.thumbnail
          ? `/public/sekolah/${sekolahId}/berita/${b.thumbnail}`
          : null,
      };
    });

    // 3. Fetch Agenda (Upcoming/Active) - Ambil 4 agenda terbaru yang belum kadaluwarsa
    const now = new Date();
    const agenda = await this.prisma.agenda.findMany({
      where: {
        sekolah_id: sekolahId,
        is_active: true,
        OR: [
          { end_date: { gte: now } },
          { end_date: null, start_date: { gte: now } },
        ],
      },
      orderBy: { start_date: 'asc' },
      take: 4,
      select: {
        id: true,
        title: true,
        description: true,
        start_date: true,
        end_date: true,
        is_all_day: true,
        is_active: true,
        created_at: true,
        updated_at: true,
      },
    });

    // 4. Fetch Gallery - Ambil 4 Galeri terbaru beserta foto-fotonya (max 6 foto per galeri)
    const gallery = await this.prisma.gallery.findMany({
      where: { sekolah_id: sekolahId },
      orderBy: { created_at: 'desc' },
      take: 4,
      select: {
        id: true,
        title: true,
        description: true,
        imagePhoto: {
          take: 6,
          select: {
            id: true,
            file_path: true,
            name: true,
            description: true,
          },
        },
      },
    });

    // 5. Fetch Pengumuman (Published, belum kadaluarsa)
    const pengumuman = await this.prisma.pengumuman.findMany({
      where: {
        sekolah_id: sekolahId,
        status: 'PUBLISHED',
        OR: [{ expiry_at: null }, { expiry_at: { gte: now } }],
      },
      orderBy: { created_at: 'desc' },
      take: 5,
      select: {
        id: true,
        icon: true,
        title: true,
        content: true,
        date_label: true,
        expiry_at: true,
        created_at: true,
      },
    });

    return {
      sekolah: {
        name: sekolah.name,
        logo: sekolah.logo,
        icon: sekolah.icon,
        alamat: sekolah.alamat,
        description: sekolah.description,
        kabupaten_kota: sekolah.kabupaten_kota,
        meta: sekolah.meta,
      },
      statistik: {
        total_siswa: totalSiswa,
        total_pegawai: totalPegawai,
        total_prestasi: totalPrestasi,
        total_ekstrakurikuler: totalEkskul,
      },
      berita: beritaWithUrl,
      agenda,
      gallery,
      pengumuman,
    };
  }
}
