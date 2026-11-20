import { PrismaClient } from '@prisma/client';

export default async function ekstrakurikulerSeed(prisma: any) {
  const allSekolah = await prisma.sekolah.findMany();

  const baseEkskulData = [
    {
      name: 'Pramuka',
      slug: 'pramuka',
      description: 'Ekstrakurikuler wajib yang membentuk karakter, kedisiplinan, dan kemandirian siswa melalui berbagai kegiatan kepanduan.',
      coach: 'Drs. Ahmad Yani',
      schedule: 'Sabtu, 14:00 - 16:30',
      image: null,
    },
    {
      name: 'Paskibra',
      slug: 'paskibra',
      description: 'Pasukan Pengibar Bendera yang melatih ketangkasan baris-berbaris, kedisiplinan fisik, dan semangat patriotisme.',
      coach: 'Serka Bambang',
      schedule: 'Senin & Kamis, 15:30 - 17:30',
      image: null,
    },
    {
      name: 'Basket',
      slug: 'basket',
      description: 'Wadah bagi siswa yang berminat dalam olahraga bola basket untuk mengembangkan teknik, stamina, dan kerjasama tim.',
      coach: 'Coach Hendra',
      schedule: 'Selasa & Jumat, 16:00 - 18:00',
      image: null,
    },
    {
      name: 'PMR (Palang Merah Remaja)',
      slug: 'pmr',
      description: 'Mempelajari pertolongan pertama, kesehatan remaja, dan pengabdian masyarakat di bawah naungan PMI.',
      coach: 'Ibu Siti Aminah, S.Kep.',
      schedule: 'Rabu, 15:00 - 17:00',
      image: null,
    },
    {
      name: 'Seni Tari',
      slug: 'seni-tari',
      description: 'Melestarikan budaya melalui tarian tradisional Aceh dan nusantara, serta mengembangkan kreativitas gerak tari modern.',
      coach: 'Cut Nyak Dhien S.Pd.',
      schedule: 'Kamis, 15:00 - 17:00',
      image: null,
    },
    {
      name: 'Rohis (Rohani Islam)',
      slug: 'rohis',
      description: 'Kegiatan keagamaan untuk memperdalam pemahaman agama Islam, akhlakul karimah, dan ukhuwah islamiyah.',
      coach: 'Ust. Zulkifli, M.Ag.',
      schedule: 'Jumat, 14:00 - 15:30',
      image: null,
    },
    {
      name: 'Pencak Silat',
      slug: 'pencak-silat',
      description: 'Seni bela diri asli Indonesia yang melatih ketangkasan, kekuatan fisik, dan nilai-nilai spiritual serta budi pekerti luhur.',
      coach: 'Bapak Ruslan',
      schedule: 'Rabu & Sabtu, 16:00 - 18:00',
      image: null,
    },
    {
      name: 'English Club',
      slug: 'english-club',
      description: 'Wadah peningkatan kemampuan berbahasa Inggris melalui debat, pidato, dan percakapan sehari-hari dalam suasana yang menyenangkan.',
      coach: 'Ms. Sarah Jane, M.Pd.',
      schedule: 'Selasa, 15:00 - 17:00',
      image: null,
    },
    {
      name: 'Karya Ilmiah Remaja (KIR)',
      slug: 'kir',
      description: 'Mengembangkan minat dalam penelitian ilmiah, eksperimen, dan inovasi teknologi untuk melatih pola pikir kritis dan analitis.',
      coach: 'Dr. M. Yunus',
      schedule: 'Kamis, 15:30 - 17:30',
      image: null,
    },
    {
      name: 'Futsal',
      slug: 'futsal',
      description: 'Cabang olahraga yang populer untuk melatih teknik bola kaki dalam ruangan, stamina, dan kerjasama tim yang solid.',
      coach: 'Coach Andi Saputra',
      schedule: 'Senin & Kamis, 16:00 - 18:00',
      image: null,
    },
  ];

  for (const sekolah of allSekolah) {
    for (const e of baseEkskulData) {
      const existingEkskul = await prisma.ekstrakurikuler.findFirst({
        where: { name: e.name, sekolah_id: sekolah.id },
      });

      if (!existingEkskul) {
        await prisma.ekstrakurikuler.create({
          data: {
            ...e,
            sekolah_id: sekolah.id,
          },
        });
      }
    }
  }
}
