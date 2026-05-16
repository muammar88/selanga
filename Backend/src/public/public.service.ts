import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class PublicService {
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

    // Ambil semua data secara paralel
    const now = new Date();
    const [totalSiswa, totalPegawai, berita, agenda, gallery, pengumuman, ppdb, ekstrakurikuler] =
      await Promise.all([
        this.prisma.siswa.count({
          where: { sekolah_id: sekolahId, status: 'aktif' },
        }),
        this.prisma.pegawai.count({
          where: { sekolah_id: sekolahId, status_aktif: 'aktif' },
        }),
        this.prisma.berita.findMany({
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
        }),
        this.prisma.agenda.findMany({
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
        }),
        this.prisma.gallery.findMany({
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
        }),
        this.prisma.pengumuman.findMany({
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
            slug: true,
            content: true,
            date_label: true,
            expiry_at: true,
            created_at: true,
          },
        }),
        this.prisma.ppdb.findFirst({
          where: {
            sekolah_id: sekolahId,
            active: true,
          },
          select: {
            active: true,
            name: true,
          },
          orderBy: { created_at: 'desc' },
        }),
        this.prisma.ekstrakurikuler.findMany({
          where: { sekolah_id: sekolahId },
          orderBy: { created_at: 'desc' },
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            image: true,
            coach: true,
            schedule: true,
          },
        }),
      ]);

    const meta: any = sekolah.meta || {};
    const prestasi = meta.prestasi || [];

    const totalPrestasi = prestasi.length;
    const totalEkskul = ekstrakurikuler.length;

    const beritaWithUrl = berita.map((b) => {
      return {
        ...b,
        thumbnail_url: b.thumbnail
          ? `/public/sekolah/${sekolahId}/berita/${b.thumbnail}`
          : null,
      };
    });

    const s = sekolah as any;
    const sosmed = [
      {
        name: 'Instagram',
        url: s.instagram_url,
        icon: 'ti ti-brand-instagram',
      },
      {
        name: 'Facebook',
        url: s.facebook_url,
        icon: 'ti ti-brand-facebook',
      },
      { name: 'YouTube', url: s.youtube_url, icon: 'ti ti-brand-youtube' },
      { name: 'Twitter', url: s.twitter_url, icon: 'ti ti-brand-x' },
      { name: 'TikTok', url: s.tiktok_url, icon: 'ti ti-brand-tiktok' },
      {
        name: 'WhatsApp',
        url: s.whatsapp_number ? `https://wa.me/${s.whatsapp_number}` : null,
        icon: 'ti ti-brand-whatsapp',
      },
    ].filter((item) => item.url);

    return {
      sekolah: {
        name: sekolah.name,
        tagline: sekolah.tagline,
        logo: sekolah.logo,
        icon: sekolah.icon,
        alamat: sekolah.alamat,
        description: sekolah.description,
        kabupaten_kota: sekolah.kabupaten_kota,
        meta: sekolah.meta,
        latitude: s.latitude,
        longitude: s.longitude,
        sosmed: sosmed,
        operational_hours: s.operational_hours,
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
      ppdb,
      ekstrakurikuler,
    };
  }
}
