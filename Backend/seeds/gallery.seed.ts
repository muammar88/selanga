import { PrismaClient } from '@prisma/client';

export default async function gallerySeed(prisma: any) {
  const allSekolah = await prisma.sekolah.findMany();

  for (const sekolah of allSekolah) {
    const galleries = [
      {
        title: 'Kegiatan Belajar Mengajar',
        description: `Dokumentasi suasana belajar mengajar di ${sekolah.name} yang interaktif, kondusif, dan menggunakan teknologi modern.`,
        photos: [
          { name: 'Belajar Kelompok MIPA', description: 'Siswa sedang berdiskusi menyelesaikan proyek sains.', file_name: 'belajar-1.jpg' },
          { name: 'Praktikum Kimia', description: 'Eksperimen kimia di laboratorium sekolah.', file_name: 'belajar-2.jpg' },
          { name: 'Presentasi Proyek', description: 'Siswa mempresentasikan hasil riset mereka.', file_name: 'belajar-3.jpg' },
        ],
      },
      {
        title: 'Fasilitas Sekolah',
        description: `Berbagai fasilitas pendukung pendidikan yang tersedia di ${sekolah.name} untuk menunjang kreativitas siswa.`,
        photos: [
          { name: 'Perpustakaan Digital', description: 'Koleksi buku lengkap dengan akses digital bagi siswa.', file_name: 'fasilitas-1.jpg' },
          { name: 'Lapangan Olahraga', description: 'Lapangan serbaguna untuk basket dan futsal.', file_name: 'fasilitas-2.jpg' },
        ],
      },
    ];

    for (const g of galleries) {
      const oldGallery = await prisma.gallery.findFirst({
        where: { title: g.title, sekolah_id: sekolah.id },
      });
      if (oldGallery) {
        await prisma.imagePhoto.deleteMany({
          where: { gallery_id: oldGallery.id },
        });
        await prisma.gallery.delete({
          where: { id: oldGallery.id },
        });
      }

      await prisma.gallery.create({
        data: {
          sekolah_id: sekolah.id,
          title: g.title,
          description: g.description,
          imagePhoto: {
            create: g.photos.map((p) => ({
              name: p.name,
              description: p.description,
              file_name: p.file_name,
              file_path: `/public/sekolah/${sekolah.id}/gallery/${p.file_name}`,
              mime_type: 'image/jpeg',
              size: 200000,
            })),
          },
        },
      });
    }
  }
}
