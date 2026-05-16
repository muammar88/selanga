import { PrismaClient } from '@prisma/client';

export default async function gallerySeed(prisma: any) {
  const sekolah = await prisma.sekolah.findFirst({
    where: { username: 'admin' },
  });

  if (!sekolah) return;

  const galleries = [
    {
      title: 'Kegiatan Belajar Mengajar',
      description: 'Dokumentasi suasana belajar mengajar di kelas yang interaktif, kondusif, dan menggunakan teknologi modern.',
      photos: [
        { name: 'Belajar Kelompok MIPA', description: 'Siswa sedang berdiskusi menyelesaikan proyek sains.', file_name: 'belajar-1.jpg' },
        { name: 'Praktikum Kimia', description: 'Eksperimen kimia di laboratorium sekolah.', file_name: 'belajar-2.jpg' },
        { name: 'Presentasi Proyek', description: 'Siswa mempresentasikan hasil riset mereka.', file_name: 'belajar-3.jpg' },
        { name: 'Ujian Berbasis Komputer', description: 'Pelaksanaan asesmen nasional di lab komputer.', file_name: 'belajar-4.jpg' },
        { name: 'Diskusi Sastra', description: 'Analisis mendalam karya sastra di kelas Bahasa.', file_name: 'belajar-5.jpg' },
        { name: 'Pembelajaran Outdoor', description: 'Eksplorasi ekosistem di halaman belakang sekolah.', file_name: 'belajar-6.jpg' },
      ],
    },
    {
      title: 'Fasilitas Sekolah',
      description: 'Berbagai fasilitas pendukung pendidikan yang tersedia di SMAN 9 Abdya untuk menunjang kreativitas siswa.',
      photos: [
        { name: 'Perpustakaan Digital', description: 'Koleksi buku lengkap dengan akses digital bagi siswa.', file_name: 'fasilitas-1.jpg' },
        { name: 'Lapangan Olahraga', description: 'Lapangan serbaguna untuk basket dan futsal.', file_name: 'fasilitas-2.jpg' },
        { name: 'Laboratorium Biologi', description: 'Peralatan mikroskop canggih untuk penelitian.', file_name: 'fasilitas-3.jpg' },
        { name: 'Aula Serbaguna', description: 'Tempat berkumpul dan menyelenggarakan acara besar.', file_name: 'fasilitas-4.jpg' },
        { name: 'Ruang Kesenian', description: 'Studio musik dan tari yang kedap suara.', file_name: 'fasilitas-5.jpg' },
        { name: 'Kantin Sehat', description: 'Penyediaan makanan bergizi dan bersih untuk siswa.', file_name: 'fasilitas-6.jpg' },
      ],
    },
    {
      title: 'Ekstrakurikuler & Seni',
      description: 'Kreativitas, bakat, dan semangat juang siswa di luar jam akademik dalam berbagai bidang.',
      photos: [
        { name: 'Latihan Tari Tradisional', description: 'Siswa melestarikan budaya melalui tarian Aceh.', file_name: 'ekskul-1.jpg' },
        { name: 'Marching Band', description: 'Latihan rutin tim Marching Band kebanggaan sekolah.', file_name: 'ekskul-2.jpg' },
        { name: 'Tim Robotik', description: 'Inovasi teknologi masa depan oleh siswa.', file_name: 'ekskul-3.jpg' },
        { name: 'Klub Fotografi', description: 'Belajar menangkap momen indah di sekitar kita.', file_name: 'ekskul-4.jpg' },
        { name: 'Pramuka Penggalang', description: 'Membangun karakter dan kedisiplinan melalui kepramukaan.', file_name: 'ekskul-5.jpg' },
        { name: 'Pentas Drama', description: 'Penampilan teater akhir tahun yang spektakuler.', file_name: 'ekskul-6.jpg' },
      ],
    },
  ];

  for (const g of galleries) {
    // Delete and recreate to ensure update (using title + sekolah_id as key)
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
