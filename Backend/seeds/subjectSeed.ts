import { PrismaClient } from '@prisma/client';

export default async function subjectSeed(prisma: PrismaClient) {
  const subjects = [
    'Matematika',
    'Bahasa Indonesia',
    'Bahasa Inggris',
    'Fisika',
    'Kimia',
    'Biologi',
    'Ekonomi',
    'Geografi',
    'Sosiologi',
    'Sejarah',
    'Pendidikan Agama',
    'PKn',
    'Olahraga',
    'Seni Budaya',
  ];

  const schools = await prisma.sekolah.findMany();

  for (const school of schools) {
    const existingSubjects = await prisma.subject.count({
      where: { sekolah_id: school.id },
    });

    if (existingSubjects === 0) {
      console.log(`Seeding subjects for school: ${school.name}`);
      for (const subjectName of subjects) {
        await prisma.subject.create({
          data: {
            sekolah_id: school.id,
            name: subjectName,
          },
        });
      }
    }
  }
}
