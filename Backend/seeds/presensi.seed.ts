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

    const dates: any[] = [];
    const today = new Date();
    
    // Hasilkan data 7 hari ke belakang (tidak termasuk hari ini dan akhir pekan)
    for (let i = 15; i > 0; i--) {
      const d = new Date(today.getTime());
      d.setDate(today.getDate() - i);
      
      // Lewati hari Minggu (0) dan Sabtu (6)
      if (d.getDay() !== 0 && d.getDay() !== 6) {
        dates.push({
          dateObj: d,
          hourIn: 7, 
          minIn: Math.floor(Math.random() * 15) + 15, // 07:15 - 07:30
          hourOut: 16, 
          minOut: Math.floor(Math.random() * 15) // 16:00 - 16:15
        });
      }
    }

    const dataList = dates.map(d => {
      const presensiDate = new Date(d.dateObj.getFullYear(), d.dateObj.getMonth(), d.dateObj.getDate());
      
      const checkIn = new Date(d.dateObj.getFullYear(), d.dateObj.getMonth(), d.dateObj.getDate(), d.hourIn, d.minIn, 0);
      const checkOut = new Date(d.dateObj.getFullYear(), d.dateObj.getMonth(), d.dateObj.getDate(), d.hourOut, d.minOut, 0);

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
