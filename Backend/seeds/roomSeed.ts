import { PrismaClient } from '@prisma/client';

export default async function roomSeed(prisma: PrismaClient) {
  const rooms = [
    'Kelas 10-A',
    'Kelas 10-B',
    'Kelas 11-IPA 1',
    'Kelas 11-IPA 2',
    'Kelas 12-IPS 1',
    'Kelas 12-IPS 2',
    'Laboratorium Komputer',
    'Laboratorium Bahasa',
    'Perpustakaan',
    'Ruang Guru',
  ];

  const schools = await prisma.sekolah.findMany();

  for (const school of schools) {
    const existingRooms = await prisma.room.count({
      where: { sekolah_id: school.id },
    });

    if (existingRooms === 0) {
      console.log(`Seeding rooms for school: ${school.name}`);
      for (const roomName of rooms) {
        await prisma.room.create({
          data: {
            sekolah_id: school.id,
            name: roomName,
          },
        });
      }
    }
  }
}
