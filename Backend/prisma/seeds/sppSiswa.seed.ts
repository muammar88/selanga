import { Gender, PrismaClient, StatusSiswa } from '@prisma/client';

export default async function sppSiswaSeed(prisma: PrismaClient) {
  const sekolahIds = [1, 2, 3, 4, 5];

  for (const sekolah_id of sekolahIds) {
    let siswaList = await prisma.siswa.findMany({
      where: { sekolah_id },
    });

    if (siswaList.length === 0) {
      const parent = await prisma.parent.create({
        data: {
          sekolah_id,
          name: 'Bapak Fulan - ' + sekolah_id,
          gender: Gender.laki_laki,
        },
      });

      // Bikin 3 siswa untuk level 10, 11, 12
      await prisma.siswa.createMany({
        data: [
          {
            sekolah_id,
            parent_id: parent.id,
            name: 'Siswa Kelas 10',
            gender: Gender.laki_laki,
            level: 10,
            tahun_ajaran_id: 1,
            status: StatusSiswa.aktif,
          },
          {
            sekolah_id,
            parent_id: parent.id,
            name: 'Siswa Kelas 11',
            gender: Gender.perempuan,
            level: 11,
            tahun_ajaran_id: 1,
            status: StatusSiswa.aktif,
          },
          {
            sekolah_id,
            parent_id: parent.id,
            name: 'Siswa Kelas 12',
            gender: Gender.laki_laki,
            level: 12,
            tahun_ajaran_id: 1,
            status: StatusSiswa.aktif,
          },
        ],
      });

      siswaList = await prisma.siswa.findMany({
        where: { sekolah_id },
      });
    }

    const actvSpps = await prisma.spp.findMany({
      where: { sekolah_id, active: true },
    });

    const sppSiswaData: any = [];

    for (const siswa of siswaList) {
      const spp = actvSpps.find((s) => s.level === siswa.level);
      if (spp) {
        // Tagihan ke-1 (Belum dibayar, amount_paid = 0)
        sppSiswaData.push({
          siswa_id: siswa.id,
          spp_id: spp.id,
          amount_billed: spp.amount || 0,
          amount_paid: 0,
          billing_month: 'Januari',
          billing_year: '2024',
          installment_number: 'Bulan 1',
        });

        // Tagihan ke-2 (Sudah dibayar / Lunas)
        sppSiswaData.push({
          siswa_id: siswa.id,
          spp_id: spp.id,
          amount_billed: spp.amount || 0,
          amount_paid: spp.amount || 0,
          billing_month: 'Februari',
          billing_year: '2024',
          paid_at: new Date(),
          installment_number: 'Bulan 2',
        });
      }
    }

    if (sppSiswaData.length > 0) {
      await prisma.sppSiswa.createMany({
        data: sppSiswaData,
        skipDuplicates: true,
      });
    }
  }
}
