
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function check() {
  const uuid = '550e8400-e29b-41d4-a716-446655440000';
  console.log(`Checking UUID: ${uuid}`);
  
  const sekolah = await prisma.sekolah.findUnique({
    where: { uuid },
    include: {
      ppdb: {
        where: { active: true }
      }
    }
  });
  
  if (!sekolah) {
    console.log('Sekolah not found');
  } else {
    console.log('Sekolah found:', sekolah.name);
    console.log('Active PPDB count:', sekolah.ppdb.length);
  }
  
  await prisma.$disconnect();
}

check();
