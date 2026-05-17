import { PrismaClient } from '@prisma/client';

export default async function presensiSeed(prisma: PrismaClient) {
  const schools = await prisma.sekolah.findMany();

  for (const school of schools) {
    const pegawaiList = await prisma.pegawai.findMany({ where: { sekolah_id: school.id } });
    const halim = pegawaiList.find(p => p.username === 'halim');
    if (!halim) continue;

    // Delete existing presensi to avoid duplicates or errors when running re-seed
    await prisma.presensi.deleteMany({
      where: { pegawai_id: halim.id }
    });

    const dates = [
      { day: 10, hourIn: 7, minIn: 15, hourOut: 16, minOut: 5 },
      { day: 11, hourIn: 7, minIn: 20, hourOut: 16, minOut: 2 },
      { day: 12, hourIn: 7, minIn: 10, hourOut: 16, minOut: 10 },
      { day: 14, hourIn: 7, minIn: 28, hourOut: 16, minOut: 0 },
      { day: 15, hourIn: 7, minIn: 15, hourOut: 16, minOut: 2 },
      { day: 16, hourIn: 7, minIn: 22, hourOut: 16, minOut: 5 },
    ];

    const dataList = dates.map(d => {
      const presensiDate = new Date(2026, 4, d.day); // 4 = May in JS Date (0-indexed)
      
      const checkIn = new Date(2026, 4, d.day, d.hourIn, d.minIn, 0);
      const checkOut = new Date(2026, 4, d.day, d.hourOut, d.minOut, 0);

      return {
        sekolah_id: school.id,
        pegawai_id: halim.id,
        check_in_time: checkIn,
        check_in_latitude: -6.2,
        check_in_longitude: 106.816666,
        check_out_time: checkOut,
        check_out_latitude: -6.2,
        check_out_longitude: 106.816666,
        presensi_date: presensiDate,
        ip: '127.0.0.1',
        created_at: new Date(),
        updated_at: new Date(),
      };
    });

    await prisma.presensi.createMany({
      data: dataList,
      skipDuplicates: true,
    });
  }
}
