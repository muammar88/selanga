import { PrismaClient } from '@prisma/client';

export default async function subjectScheduleSeed(prisma: PrismaClient) {
  await prisma.subjectSchedule.createMany({
    data: [
      {
        sekolah_id: 1,
        subject_id: 1,
        pegawai_id: 1,
        kelas_id: 1,
        room_id: 1,
        day: 'senin',
        start_time: '08:00',
        end_time: '10:00',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
