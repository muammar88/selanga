import { PrismaClient } from '@prisma/client';

export default async function subjectScheduleSeed(prisma: PrismaClient) {
  const schools = await prisma.sekolah.findMany();

  for (const school of schools) {
    const subjects = await prisma.subject.findMany({ where: { sekolah_id: school.id } });
    const kelasList = await prisma.kelas.findMany({ where: { sekolah_id: school.id } });
    const rooms = await prisma.room.findMany({ where: { sekolah_id: school.id } });
    const pegawaiList = await prisma.pegawai.findMany({ where: { sekolah_id: school.id } });

    const halim = pegawaiList.find(p => p.username === 'halim');
    if (!halim) continue;

    if (subjects.length > 0 && kelasList.length > 0 && rooms.length > 0) {
      // Delete any existing schedules for halim to make it clean and idempotent
      await prisma.subjectSchedule.deleteMany({
        where: { pegawai_id: halim.id }
      });

      await prisma.subjectSchedule.createMany({
        data: [
          {
            sekolah_id: school.id,
            subject_id: subjects[0].id, // Matematika
            pegawai_id: halim.id,
            kelas_id: kelasList[0].id,
            room_id: rooms[0].id,
            day: 'senin',
            start_time: '08:00',
            end_time: '09:30',
            created_at: new Date(),
            updated_at: new Date(),
          },
          {
            sekolah_id: school.id,
            subject_id: subjects[Math.min(1, subjects.length - 1)].id, // Bahasa Indonesia
            pegawai_id: halim.id,
            kelas_id: kelasList[Math.min(1, kelasList.length - 1)].id,
            room_id: rooms[Math.min(1, rooms.length - 1)].id,
            day: 'senin',
            start_time: '10:15',
            end_time: '11:45',
            created_at: new Date(),
            updated_at: new Date(),
          },
          {
            sekolah_id: school.id,
            subject_id: subjects[Math.min(3, subjects.length - 1)].id, // Fisika
            pegawai_id: halim.id,
            kelas_id: kelasList[Math.min(2, kelasList.length - 1)].id,
            room_id: rooms[Math.min(2, rooms.length - 1)].id,
            day: 'selasa',
            start_time: '08:00',
            end_time: '09:30',
            created_at: new Date(),
            updated_at: new Date(),
          },
          {
            sekolah_id: school.id,
            subject_id: subjects[Math.min(3, subjects.length - 1)].id, // Fisika
            pegawai_id: halim.id,
            kelas_id: kelasList[Math.min(3, kelasList.length - 1)].id,
            room_id: rooms[Math.min(3, rooms.length - 1)].id,
            day: 'selasa',
            start_time: '10:15',
            end_time: '11:45',
            created_at: new Date(),
            updated_at: new Date(),
          },
          {
            sekolah_id: school.id,
            subject_id: subjects[0].id, // Matematika
            pegawai_id: halim.id,
            kelas_id: kelasList[Math.min(4, kelasList.length - 1)].id,
            room_id: rooms[Math.min(4, rooms.length - 1)].id,
            day: 'rabu',
            start_time: '09:00',
            end_time: '10:30',
            created_at: new Date(),
            updated_at: new Date(),
          },
          {
            sekolah_id: school.id,
            subject_id: subjects[Math.min(2, subjects.length - 1)].id, // Bahasa Inggris
            pegawai_id: halim.id,
            kelas_id: kelasList[0].id,
            room_id: rooms[0].id,
            day: 'kamis',
            start_time: '08:00',
            end_time: '09:30',
            created_at: new Date(),
            updated_at: new Date(),
          },
          {
            sekolah_id: school.id,
            subject_id: subjects[Math.min(4, subjects.length - 1)].id, // Kimia
            pegawai_id: halim.id,
            kelas_id: kelasList[Math.min(1, kelasList.length - 1)].id,
            room_id: rooms[Math.min(1, rooms.length - 1)].id,
            day: 'kamis',
            start_time: '10:15',
            end_time: '11:45',
            created_at: new Date(),
            updated_at: new Date(),
          },
          {
            sekolah_id: school.id,
            subject_id: subjects[0].id, // Matematika
            pegawai_id: halim.id,
            kelas_id: kelasList[Math.min(2, kelasList.length - 1)].id,
            room_id: rooms[Math.min(2, rooms.length - 1)].id,
            day: 'jumat',
            start_time: '07:30',
            end_time: '09:00',
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
        skipDuplicates: true,
      });
    }
  }
}
