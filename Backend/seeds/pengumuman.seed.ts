import { PrismaClient, StatusPengumuman } from '@prisma/client';

export default async function pengumumanSeed(prisma: PrismaClient) {
  const allSekolah = await prisma.sekolah.findMany();

  for (const sekolah of allSekolah) {
    const data = [
      {
        icon: 'ti ti-speakerphone',
        title: `Pendaftaran Peserta Didik Baru (PPDB) ${sekolah.name} 2025/2026`,
        slug: `pendaftaran-peserta-didik-baru-ppdb-20252026-${sekolah.id}`,
        content:
          `<p>Pendaftaran gelombang pertama dibuka mulai 1 Juni 2025 melalui portal resmi sekolah. Seluruh calon siswa diimbau untuk menyiapkan berkas digital seperti Kartu Keluarga, Akta Kelahiran, dan Ijazah terakhir.</p><p>Proses seleksi akan dilakukan secara transparan melalui sistem poin zonasi dan jalur prestasi. Informasi lebih lanjut dapat dilihat pada menu PPDB di website ini.</p>`,
        date_label: '1 Juni 2025 - Penting',
        status: StatusPengumuman.PUBLISHED,
      },
      {
        icon: 'ti ti-calendar-event',
        title: 'Jadwal Pengambilan Raport Semester Ganjil',
        slug: `jadwal-pengambilan-raport-semester-ganjil-${sekolah.id}`,
        content:
          '<p>Pengambilan raport dilakukan oleh orang tua/wali murid di ruang kelas masing-masing. Pertemuan dimulai pukul 08.00 WIB dengan agenda rapat komite singkat di aula sebelum pembagian raport.</p><p>Siswa diwajibkan hadir mendampingi orang tua with mengenakan seragam sekolah lengkap.</p>',
        date_label: '15 Des 2024',
        status: StatusPengumuman.PUBLISHED,
      },
      {
        icon: 'ti ti-trophy',
        title: 'Pengumuman Hasil Seleksi Olimpiade Sains',
        slug: `pengumuman-hasil-seleksi-olimpiade-sains-${sekolah.id}`,
        content:
          '<p>Selamat kepada siswa yang lolos ke tingkat provinsi. Nama-nama siswa yang terpilih dapat dilihat pada lampiran di bawah ini. Jadwal pembinaan intensif akan dimulai minggu depan di laboratorium komputer.</p><p>Tetap semangat dan jaga kondisi fisik demi hasil terbaik di tingkat provinsi!</p>',
        date_label: '10 Mei 2025',
        status: StatusPengumuman.PUBLISHED,
      },
    ];

    for (const item of data) {
      const existing = await prisma.pengumuman.findFirst({
        where: { slug: item.slug, sekolah_id: sekolah.id },
      });

      if (!existing) {
        await prisma.pengumuman.create({
          data: {
            ...item,
            sekolah_id: sekolah.id,
          },
        });
      }
    }
  }

  console.log('Seeded Pengumuman successfully');
}
