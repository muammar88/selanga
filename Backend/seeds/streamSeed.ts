import { PrismaClient } from '@prisma/client';

export default async function streamSeed(prisma: PrismaClient) {
  const streams = ['IPA', 'IPS', 'Bahasa'];

  const schools = await prisma.sekolah.findMany();

  for (const school of schools) {
    const existingStreams = await prisma.stream.count({
      where: { sekolah_id: school.id },
    });

    if (existingStreams === 0) {
      console.log(`Seeding streams for school: ${school.name}`);
      for (const streamName of streams) {
        await prisma.stream.create({
          data: {
            sekolah_id: school.id,
            name: streamName,
          },
        });
      }
    }
  }
}
