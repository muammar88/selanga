import { PrismaClient } from '@prisma/client';

export default async function kelasSeed(prisma: PrismaClient) {
  const schools = await prisma.sekolah.findMany();

  for (const school of schools) {
    const existingKelas = await prisma.kelas.count({
      where: { sekolah_id: school.id },
    });

    if (existingKelas === 0) {
      console.log(`Seeding kelas for school: ${school.name}`);

      const streams = await prisma.stream.findMany({
        where: { sekolah_id: school.id },
      });

      for (const stream of streams) {
        const classPrefixes = ['X', 'XI', 'XII'];

        for (const prefix of classPrefixes) {
          // Create 2 classes for each grade and stream
          for (let i = 1; i <= 2; i++) {
            await prisma.kelas.create({
              data: {
                sekolah_id: school.id,
                stream_id: stream.id,
                name: `${prefix} ${stream.name} ${i}`,
              },
            });
          }
        }
      }
    }
  }
}
