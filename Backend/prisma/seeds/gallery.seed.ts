import { PrismaClient } from '@prisma/client';

export default async function gallerySeed(prisma: any) {
  const sekolah = await prisma.sekolah.findFirst({
    where: { username: 'admin' },
  });

  if (!sekolah) return;

  const galleries = [
    {
      title: 'Kegiatan Belajar Mengajar',
      description: 'Dokumentasi suasana belajar mengajar di kelas yang interaktif dan kondusif.',
      photos: [
        {
          name: 'Belajar Kelompok MIPA',
          description: 'Siswa sedang berdiskusi menyelesaikan proyek sains.',
          file_name: 'belajar-1.jpg',
          file_path: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?q=80&w=1000',
          mime_type: 'image/jpeg',
          size: 150000,
        },
        {
          name: 'Praktikum Kimia',
          description: 'Eksperimen kimia di laboratorium sekolah.',
          file_name: 'belajar-2.jpg',
          file_path: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?q=80&w=1000',
          mime_type: 'image/jpeg',
          size: 180000,
        },
      ],
    },
    {
      title: 'Fasilitas Sekolah',
      description: 'Berbagai fasilitas pendukung pendidikan yang tersedia di SMAN 9 Abdya.',
      photos: [
        {
          name: 'Perpustakaan Digital',
          description: 'Koleksi buku lengkap dengan akses digital bagi siswa.',
          file_name: 'fasilitas-1.jpg',
          file_path: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?q=80&w=1000',
          mime_type: 'image/jpeg',
          size: 210000,
        },
        {
          name: 'Lapangan Olahraga',
          description: 'Lapangan serbaguna untuk basket dan futsal.',
          file_name: 'fasilitas-2.jpg',
          file_path: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?q=80&w=1000',
          mime_type: 'image/jpeg',
          size: 195000,
        },
      ],
    },
    {
      title: 'Ekstrakurikuler & Seni',
      description: 'Kreativitas dan bakat siswa di luar jam akademik.',
      photos: [
        {
          name: 'Latihan Tari Tradisional',
          description: 'Siswa melestarikan budaya melalui tarian Aceh.',
          file_name: 'ekskul-1.jpg',
          file_path: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?q=80&w=1000',
          mime_type: 'image/jpeg',
          size: 160000,
        },
        {
          name: 'Marching Band',
          description: 'Latihan rutin tim Marching Band kebanggaan sekolah.',
          file_name: 'ekskul-2.jpg',
          file_path: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=1000',
          mime_type: 'image/jpeg',
          size: 250000,
        },
      ],
    },
  ];

  for (const g of galleries) {
    const existingGallery = await prisma.gallery.findFirst({
      where: { title: g.title, sekolah_id: sekolah.id },
    });

    if (!existingGallery) {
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
              file_path: p.file_path,
              mime_type: p.mime_type,
              size: p.size,
            })),
          },
        },
      });
    }
  }
}
