import { PrismaClient } from '@prisma/client';
import ppdbLandingSeed from '../prisma/seeds/ppdbLanding.seed';

const prisma = new PrismaClient();

async function main() {
  await ppdbLandingSeed(prisma);
  console.log('PPDB landing seeded successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
