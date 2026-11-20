import { PrismaClient } from '@prisma/client';

export default async function strukturSeed(prisma: PrismaClient) {
  const sekolahs = await prisma.sekolah.findMany();

  for (const sekolah of sekolahs) {
    const pegawais = await prisma.pegawai.findMany({
      where: { sekolah_id: sekolah.id },
      take: 6,
    });

    if (pegawais.length === 0) continue;

    // Bersihkan data lama untuk sekolah ini
    await prisma.strukturOrganisasi.deleteMany({
      where: { sekolah_id: sekolah.id },
    });

    const roles = [
      'Kepala Sekolah',
      'Wakil Kepala Sekolah Bidang Kurikulum',
      'Wakil Kepala Sekolah Bidang Kesiswaan',
      'Wakil Kepala Sekolah Bidang Sarana Prasarana',
      'Kepala Tata Usaha',
      'Bendahara Sekolah',
    ];

    const strukturData = roles.map((role, index) => {
      // Ambil pegawai secara bergiliran atau null jika pegawai tidak cukup
      const pegawai = pegawais[index % pegawais.length];
      
      return {
        sekolah_id: sekolah.id,
        pegawai_id: pegawai ? pegawai.id : null,
        title: role,
        sort_order: index + 1,
      };
    });

    for (const data of strukturData) {
      await prisma.strukturOrganisasi.create({
        data,
      });
    }

    console.log(`Seeded Struktur Organisasi for ${sekolah.name} successfully`);
  }
}
