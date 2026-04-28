import { Gender, PrismaClient, StatusSiswa } from '@prisma/client';

const BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export default async function sppSiswaSeed(prisma: PrismaClient) {
  const sekolah_id = 1; // Target sekolah_id 1 untuk data testing yang fokus

  // 1. Pastikan tahun ajaran ada
  const tahunAjaran = await prisma.tahunAjaran.findFirst({
    where: { sekolah_id },
    orderBy: { id: 'asc' },
  });

  if (!tahunAjaran) {
    console.log('❌ Tahun ajaran tidak ditemukan untuk sekolah 1');
    return;
  }

  // 2. Pastikan parent ada
  let parent = await prisma.parent.findFirst({ where: { sekolah_id } });
  if (!parent) {
    parent = await prisma.parent.create({
      data: { sekolah_id, name: 'Bapak Fulan Seed', gender: Gender.laki_laki },
    });
  }

  // 3. Pastikan SPP aktif ada untuk level 10, 11, 12
  const existingSpps = await prisma.spp.findMany({
    where: { sekolah_id, active: true },
  });

  if (existingSpps.length === 0) {
    await prisma.spp.createMany({
      data: [
        { sekolah_id, level: 10, amount: 200000, active: true },
        { sekolah_id, level: 11, amount: 225000, active: true },
        { sekolah_id, level: 12, amount: 250000, active: true },
      ],
      skipDuplicates: true,
    });
  }

  const sppList = await prisma.spp.findMany({
    where: { sekolah_id, active: true },
  });

  // 4. Pastikan ada cukup siswa (10 siswa berbeda nama untuk variasi)
  let siswaList = await prisma.siswa.findMany({
    where: { sekolah_id, status: StatusSiswa.aktif },
  });

  if (siswaList.length < 10) {
    const namaList = [
      { name: 'Ahmad Fauzi', gender: Gender.laki_laki, level: 10 },
      { name: 'Budi Santoso', gender: Gender.laki_laki, level: 10 },
      { name: 'Citra Dewi', gender: Gender.perempuan, level: 10 },
      { name: 'Dini Rahayu', gender: Gender.perempuan, level: 11 },
      { name: 'Eko Prasetyo', gender: Gender.laki_laki, level: 11 },
      { name: 'Fitri Handayani', gender: Gender.perempuan, level: 11 },
      { name: 'Gilang Ramadhan', gender: Gender.laki_laki, level: 12 },
      { name: 'Hani Safitri', gender: Gender.perempuan, level: 12 },
      { name: 'Irfan Maulana', gender: Gender.laki_laki, level: 12 },
      { name: 'Jihan Nabila', gender: Gender.perempuan, level: 10 },
    ];

    await prisma.siswa.createMany({
      data: namaList.map((s) => ({
        sekolah_id,
        parent_id: parent.id,
        tahun_ajaran_id: tahunAjaran.id,
        status: StatusSiswa.aktif,
        name: s.name,
        gender: s.gender,
        level: s.level,
      })),
      skipDuplicates: true,
    });

    siswaList = await prisma.siswa.findMany({
      where: { sekolah_id, status: StatusSiswa.aktif },
    });
  }

  // 5. Buat invoice dummy untuk tagihan yang sudah lunas multi-bulan
  const invoice1 = await prisma.sppIntallmentInfo.create({
    data: {
      sekolah_id,
      installment_number: `INV-SPP-SEED-${Date.now()}-001`,
      description: 'Pembayaran SPP 3 Bulan (Jan-Mar 2024) a.n. Orang Tua',
    },
  });

  const invoice2 = await prisma.sppIntallmentInfo.create({
    data: {
      sekolah_id,
      installment_number: `INV-SPP-SEED-${Date.now()}-002`,
      description: 'Pembayaran SPP 2 Bulan (Apr-Mei 2024) a.n. Orang Tua',
    },
  });

  // 6. Generate 50 record SppSiswa
  // Strategi: setiap siswa mendapat tagihan 5 bulan (Jan-Mei 2024), total = 10 siswa x 5 bulan = 50 record
  const sppSiswaData: any[] = [];
  const TAHUN = '2024';
  const BULAN_SEED = BULAN.slice(0, 5); // Jan - Mei

  for (const siswa of siswaList.slice(0, 10)) {
    const spp = sppList.find((s) => s.level === siswa.level) || sppList[0];
    const amount = spp?.amount || 200000;

    for (let i = 0; i < BULAN_SEED.length; i++) {
      const bulan = BULAN_SEED[i];
      const isLunas = i < 3; // Jan, Feb, Mar = Lunas | Apr, Mei = Belum Lunas

      let installment_info_id: number | null = null;
      if (i < 3) {
        installment_info_id = invoice1.id; // Bulan 1-3 masuk invoice1
      } else if (i === 3) {
        installment_info_id = invoice2.id; // Bulan 4 masuk invoice2
      }
      // Bulan 5 (Mei) belum bayar & belum ada invoice

      sppSiswaData.push({
        sekolah_id,
        siswa_id: siswa.id,
        spp_id: spp.id,
        amount_billed: amount,
        amount_paid: isLunas ? amount : 0,
        billing_month: bulan,
        billing_year: TAHUN,
        paid_at: isLunas ? new Date(`2024-0${i + 1}-05`) : null,
        installment_info_id,
      });
    }
  }

  const result = await prisma.sppSiswa.createMany({
    data: sppSiswaData,
    skipDuplicates: true,
  });

  console.log(
    `SPP Siswa Seed: ${result.count} record berhasil dibuat untuk sekolah ${sekolah_id}`,
  );
  console.log(
    `   Distribusi: ${result.count} tagihan dari ${siswaList.slice(0, 10).length} siswa x 5 bulan (Jan-Mei 2024)`,
  );
  console.log(`   Lunas: Jan, Feb, Mar (via 2 Invoice)`);
  console.log(`   Belum Lunas: Apr, Mei (tunggakan)`);
}
