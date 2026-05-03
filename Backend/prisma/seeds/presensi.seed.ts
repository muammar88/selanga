import { PrismaClient } from '@prisma/client';

export default async function presensiSeed(prisma: PrismaClient) {
  await prisma.presensi.createMany({
    data: [
      {
        sekolah_id: 1,
        pegawai_id: 1,
        check_in_time: new Date(),
        check_in_latitude: -6.2,
        check_in_longitude: 106.816666,
        check_out_time: new Date(new Date().getTime() + 8 * 60 * 60 * 1000),
        check_out_latitude: -6.2,
        check_out_longitude: 106.816666,
        presensi_date: new Date(),
        ip: '',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
