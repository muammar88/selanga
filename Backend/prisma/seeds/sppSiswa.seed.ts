import { Gender, PrismaClient, StatusSiswa } from '@prisma/client';

export default async function sppSiswaSeed(prisma: PrismaClient) {
  const sekolahIds = [1, 2, 3, 4, 5];

  for (const sekolah_id of sekolahIds) {
    // ambil tahun ajaran (hindari hardcode)
    const tahunAjaran = await prisma.tahunAjaran.findFirst({
      where: { sekolah_id },
      orderBy: { id: 'asc' },
    });

    if (!tahunAjaran) {
      console.log(
        `❌ Tahun ajaran tidak ditemukan untuk sekolah ${sekolah_id}`,
      );
      continue;
    }

    let siswaList = await prisma.siswa.findMany({
      where: {
        sekolah_id,
        status: StatusSiswa.aktif,
      },
    });

    // jika belum ada siswa → buat dummy
    if (siswaList.length === 0) {
      const parent = await prisma.parent.create({
        data: {
          sekolah_id,
          name: 'Bapak Fulan - ' + sekolah_id,
          gender: Gender.laki_laki,
        },
      });

      await prisma.siswa.createMany({
        data: [
          {
            sekolah_id,
            parent_id: parent.id,
            name: 'Siswa Kelas 10',
            gender: Gender.laki_laki,
            level: 10,
            tahun_ajaran_id: tahunAjaran.id,
            status: StatusSiswa.aktif,
          },
          {
            sekolah_id,
            parent_id: parent.id,
            name: 'Siswa Kelas 11',
            gender: Gender.perempuan,
            level: 11,
            tahun_ajaran_id: tahunAjaran.id,
            status: StatusSiswa.aktif,
          },
          {
            sekolah_id,
            parent_id: parent.id,
            name: 'Siswa Kelas 12',
            gender: Gender.laki_laki,
            level: 12,
            tahun_ajaran_id: tahunAjaran.id,
            status: StatusSiswa.aktif,
          },
        ],
      });

      siswaList = await prisma.siswa.findMany({
        where: { sekolah_id, status: StatusSiswa.aktif },
      });
    }

    const actvSpps = await prisma.spp.findMany({
      where: {
        sekolah_id,
        active: true,
      },
    });

    if (actvSpps.length === 0) {
      console.log(`⚠️ Tidak ada SPP aktif di sekolah ${sekolah_id}`);
      continue;
    }

    const sppSiswaData: any[] = [];

    for (const siswa of siswaList) {
      const spp = actvSpps.find((s) => s.level === siswa.level);

      if (!spp) continue;

      // Januari (belum bayar)
      sppSiswaData.push({
        sekolah_id,
        siswa_id: siswa.id,
        spp_id: spp.id,
        amount_billed: spp.amount || 0,
        amount_paid: 0,
        billing_month: 'Januari',
        billing_year: '2024',
      });

      // Februari (sudah bayar)
      sppSiswaData.push({
        sekolah_id, // ✅ FIX: WAJIB ADA
        siswa_id: siswa.id,
        spp_id: spp.id,
        amount_billed: spp.amount || 0,
        amount_paid: spp.amount || 0,
        billing_month: 'Februari',
        billing_year: '2024',
        paid_at: new Date(),
      });
    }

    if (sppSiswaData.length > 0) {
      await prisma.sppSiswa.createMany({
        data: sppSiswaData,
        skipDuplicates: true,
      });

      console.log(`✅ SPP siswa berhasil untuk sekolah ${sekolah_id}`);
    }
  }
}
